import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function POST(request: NextRequest) {
	const client = await pool.connect();

	try {
		const { id_purchase_order, returnDate, reason, imgEvidenceUrl, items } = await request.json();

		if (!id_purchase_order || !returnDate || !reason || !items || items.length === 0) {
			return NextResponse.json(
				{ message: 'Purchase order ID, return date, reason, and items are required.' },
				{ status: 400 }
			);
		}

		// Validate that all items have returnAmount > 0 (coerce to number)
		const invalidItems = items.filter((item: any) => {
			const amt = Number(item.returnAmount);
			return isNaN(amt) || amt <= 0;
		});
		if (invalidItems.length > 0) {
			return NextResponse.json(
				{ message: 'All return items must have a return amount greater than 0.' },
				{ status: 400 }
			);
		}

		await client.query('BEGIN');

		// Check if PO exists
		const poResult = await client.query(
			`SELECT id_purchase_order, confirmation_status
			 FROM purchase_order
			 WHERE id_purchase_order = $1`,
			[id_purchase_order]
		);

		if (poResult.rowCount === 0) {
			await client.query('ROLLBACK');
			return NextResponse.json(
				{ message: 'Purchase order not found.' },
				{ status: 404 }
			);
		}

        // Removed check for confirmation_status !== 'Confirmed' to allow returns for any PO

		// Check if there's already a pending return request for this PO
		const existingReturnResult = await client.query(
			`SELECT id_return
			 FROM return_order
			 WHERE id_purchase_order = $1 AND return_status = 'Waiting Approval'`,
			[id_purchase_order]
		);

		if (existingReturnResult.rowCount && existingReturnResult.rowCount > 0) {
			await client.query('ROLLBACK');
			return NextResponse.json(
				{ message: 'There is already a pending return request for this purchase order.' },
				{ status: 409 }
			);
		}

		// Get purchase order items with their prices to calculate total value
		const poItemsResult = await client.query(
			`SELECT poi.id_po_item, poi.id_daftar_stok, poi.quantity, ds.price_per_unit
			 FROM purchase_order_item poi
			 JOIN daftar_stok ds ON ds.id_daftar_stok = poi.id_daftar_stok
			 WHERE poi.id_purchase_order = $1`,
			[id_purchase_order]
		);

		// Calculate total value
		let totalValue = 0;
		for (const item of items) {
			const poItem = poItemsResult.rows.find((pi: any) => pi.id_daftar_stok === item.id_daftar_stok);
			if (!poItem) {
				await client.query('ROLLBACK');
				return NextResponse.json(
					{ message: `Stock item ${item.id_daftar_stok} not found in purchase order.` },
					{ status: 400 }
				);
			}

			// Check if return amount doesn't exceed PO quantity
			if (item.returnAmount > poItem.quantity) {
				await client.query('ROLLBACK');
				return NextResponse.json(
					{ message: `Return amount for ${item.stock_name} exceeds ordered quantity.` },
					{ status: 400 }
				);
			}

			totalValue += item.returnAmount * poItem.price_per_unit;
		}

		// Generate ID for return order
		const returnId = `RET-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

		// Insert return order
		const insertReturnQuery = `
			INSERT INTO return_order (
				id_return,
				id_purchase_order,
				total_value,
				return_date,
				return_status,
				reason,
				img_evidence_url
			) VALUES ($1, $2, $3, $4, $5, $6, $7)
			RETURNING id_return
		`;

		await client.query(insertReturnQuery, [
			returnId,
			id_purchase_order,
			totalValue,
			returnDate,
			'Waiting Approval',
			reason,
			imgEvidenceUrl || null
		]);


		// Insert return items
		for (const item of items) {
			const returnItemId = `RETI-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
			const insertReturnItemQuery = `
				INSERT INTO return_item (
					id_return_item,
					id_return,
					id_daftar_stok,
					quantity
				) VALUES ($1, $2, $3, $4)
			`;
			await client.query(insertReturnItemQuery, [
				returnItemId,
				returnId,
				item.id_daftar_stok,
				item.returnAmount
			]);
		}


		// Update purchase_order: set confirmation_status and received_date
		await client.query(
			`UPDATE purchase_order SET confirmation_status = 'Partly Returned', received_date = $1, img_evidence_url = $2 WHERE id_purchase_order = $3`,
			[returnDate || new Date(), imgEvidenceUrl || null, id_purchase_order]
		);

		// Update daftar_stok: add the non-returned amount to stock for each item
		for (const item of items) {
			// Calculate the amount to add to stock: ordered quantity - returnAmount
			const amountToAdd = item.quantity - item.returnAmount;
			if (amountToAdd > 0) {
				await client.query(
					`UPDATE daftar_stok SET quantity = quantity + $1 WHERE id_daftar_stok = $2`,
					[amountToAdd, item.id_daftar_stok]
				);
			}
		}


		// Send email to Kepala Purchasing with return details
		// Get outlet_id from purchase_order
		let outletId = null;
		let outletName = '';
		try {
			const poRes = await client.query('SELECT outlet_id FROM purchase_order WHERE id_purchase_order = $1', [id_purchase_order]);
			outletId = poRes.rows[0]?.outlet_id;
			if (outletId) {
				const outletRes = await client.query('SELECT outlet_name FROM outlet WHERE id_outlet = $1', [outletId]);
				outletName = outletRes.rows[0]?.outlet_name || outletId;
			}
		} catch {}

		// Get Kepala Purchasing users for this outlet
		let kepalaList = [];
		if (outletId) {
			const kepalaRes = await client.query('SELECT username, email FROM users WHERE outlet_id = $1 AND role = \'Kepala Purchasing\'', [outletId]);
			kepalaList = kepalaRes.rows;
		}

		// Prepare return item details
		let itemsDetail = '';
		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			let stockName = item.stock_name;
			if (!stockName) {
				const stockRes = await client.query('SELECT stock_name FROM daftar_stok WHERE id_daftar_stok = $1', [item.id_daftar_stok]);
				stockName = stockRes.rows[0]?.stock_name || item.id_daftar_stok;
			}
			itemsDetail += `${i + 1}. ${stockName} - Qty: ${item.returnAmount}\n`;
		}

		if (kepalaList.length > 0) {
			const { Resend } = await import('resend');
			const resend = new Resend(process.env.RESEND_API_KEY);
			for (const kepala of kepalaList) {
				const emailText = `Halo ${kepala.username} (Kepala Purchasing),\n\nTerdapat permintaan return baru untuk outlet ${outletName}.\n\nDetail barang yang ingin direturn:\n${itemsDetail}\nAlasan: ${reason}\n\nSilakan buka aplikasi Saleskuy untuk melakukan approval return order ini.\n\nTerima kasih.`;
				try {
					await resend.emails.send({
						from: 'delivered+autosender@resend.dev',
						to: kepala.email,
						subject: `Approval Needed: Return Request for PO ${id_purchase_order}`,
						text: emailText,
					});
				} catch (e) {
					console.error('Email failed:', e);
				}
			}
		}

		await client.query('COMMIT');

		return NextResponse.json(
			{ 
				message: 'Return request submitted successfully!',
				data: { id_return: returnId }
			},
			{ status: 201 }
		);

	} catch (error: any) {
		await client.query('ROLLBACK');
		console.error('Request return API error:', error);
		return NextResponse.json(
			{ message: 'Failed to submit return request.' },
			{ status: 500 }
		);
	} finally {
		client.release();
	}
}

// GET endpoint to check if PO has pending return request
export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const poId = searchParams.get('poId');

		if (!poId) {
			return NextResponse.json(
				{ message: 'Purchase order ID is required.' },
				{ status: 400 }
			);
		}

		const result = await pool.query(
			`SELECT id_return, return_status
			 FROM return_order
			 WHERE id_purchase_order = $1 AND return_status = 'Waiting Approval'
			 LIMIT 1`,
			[poId]
		);

		let returnItems = [];
		if (result.rows[0]) {
			// Fetch return items with stock details
			const itemsResult = await pool.query(
				`SELECT ri.id_return_item, ri.id_daftar_stok, ri.quantity as return_amount,
				        ds.stock_name, ds.unit_name, poi.quantity as po_quantity
				 FROM return_item ri
				 JOIN daftar_stok ds ON ds.id_daftar_stok = ri.id_daftar_stok
				 JOIN purchase_order_item poi ON poi.id_daftar_stok = ri.id_daftar_stok 
				 WHERE ri.id_return = $1 AND poi.id_purchase_order = $2`,
				[result.rows[0].id_return, poId]
			);
			returnItems = itemsResult.rows;
		}

		return NextResponse.json(
			{ 
				hasPendingReturn: result.rowCount ? result.rowCount > 0 : false,
				data: result.rows[0] || null,
				returnItems: returnItems
			},
			{ status: 200 }
		);
	} catch (error) {
		console.error('Check return status API error:', error);
		return NextResponse.json(
			{ message: 'Failed to check return status.' },
			{ status: 500 }
		);
	}
}
