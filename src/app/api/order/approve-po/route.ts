import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';
import { Resend } from 'resend';

type ApprovalAction = 'approve' | 'reject';

type ApprovalRole = 'Kepala Purchasing' | 'Kepala Gudang';

export async function POST(request: NextRequest) {
	try {
		const { id, action, role } = await request.json();

		if (!id || !action || !role) {
			return NextResponse.json(
				{ message: 'Purchase order ID, action, and role are required.' },
				{ status: 400 }
			);
		}

		if (action !== 'approve' && action !== 'reject') {
			return NextResponse.json(
				{ message: 'Invalid action.' },
				{ status: 400 }
			);
		}

		let nextStatus: string | null = null;
		let nextConfirmationStatus: string | null = null;

		if (role === 'Kepala Purchasing') {
			nextStatus = action === 'approve' ? 'Waiting Approval 2' : 'Rejected Approval 1';
		} else if (role === 'Kepala Gudang') {
			nextStatus = action === 'approve' ? 'Fully Approved' : 'Rejected Approval 2';
			if (action === 'approve') {
				nextConfirmationStatus = 'Pending';
			}
		}

		if (!nextStatus) {
			return NextResponse.json(
				{ message: 'Invalid role for approval.' },
				{ status: 400 }
			);
		}

		const result = await pool.query(
			`UPDATE purchase_order
			 SET po_status = $1,
				 confirmation_status = COALESCE($2, confirmation_status),
				 updated_at = NOW()
			 WHERE id_purchase_order = $3
			 RETURNING id_purchase_order, outlet_id, order_number`,
			[nextStatus, nextConfirmationStatus, id]
		);

		if (result.rowCount === 0) {
			return NextResponse.json(
				{ message: 'Purchase order not found.' },
				{ status: 404 }
			);
		}

		// Fetch PO details for email
		const poQuery = `
			SELECT po.id_purchase_order, po.order_number, po.outlet_id, po.total_value, po.order_date, o.outlet_name
			FROM purchase_order po
			LEFT JOIN outlet o ON po.outlet_id = o.id_outlet
			WHERE po.id_purchase_order = $1
		`;
		const poRes = await pool.query(poQuery, [id]);
		const po = poRes.rows[0];

		// Fetch PO items with stock and supplier info
		const itemsQuery = `
			SELECT poi.quantity, ds.stock_name, ds.unit_name, s.supplier_name, s.supplier_email
			FROM purchase_order_item poi
			LEFT JOIN daftar_stok ds ON poi.id_daftar_stok = ds.id_daftar_stok
			LEFT JOIN supplier s ON ds.id_supplier = s.id_supplier
			WHERE poi.id_purchase_order = $1
		`;
		const itemsRes = await pool.query(itemsQuery, [id]);
		const items = itemsRes.rows;

		// Send email logic
		const resend = new Resend(process.env.RESEND_API_KEY);

		if (role === 'Kepala Purchasing' && action === 'approve') {
			// Notify all Kepala Gudang in the same outlet
			const gudangQuery = `
				SELECT username, email FROM users WHERE outlet_id = $1 AND role = 'Kepala Gudang'
			`;
			const gudangRes = await pool.query(gudangQuery, [po.outlet_id]);
			for (const gudang of gudangRes.rows) {
				const itemsDetail = items.map((item, idx) => `${idx+1}. ${item.stock_name} - Qty: ${item.quantity} ${item.unit_name || ''} - Price: Rp ${item.price_per_unit || '-'} `).join('\n');
				const emailText = `Halo ${gudang.username} (Kepala Gudang),\n\nPurchase order ${po.order_number} untuk outlet ${po.outlet_name} telah disetujui oleh Kepala Purchasing.\n\nDetail Pesanan:\n${itemsDetail}\n\nSilakan buka aplikasi Saleskuy untuk melakukan approval tahap berikutnya.\n\nTerima kasih.`;
				try {
					await resend.emails.send({
						from: 'delivered+autosender@resend.dev',
						to: 'notputra047@gmail.com',
						subject: `Approval Needed: Purchase Order ${po.order_number}`,
						text: emailText,
					});
				} catch (emailError) {
					console.error('Resend email error (Kepala Gudang):', emailError);
				}
			}
		}

		if (role === 'Kepala Gudang' && action === 'approve') {
			// Notify all suppliers for the PO items
			const supplierMap = new Map();
			for (const item of items) {
				if (item.supplier_email && !supplierMap.has(item.supplier_email)) {
					supplierMap.set(item.supplier_email, item.supplier_name);
				}
			}
			for (const [supplierEmail, supplierName] of supplierMap.entries()) {
				// Only show items for this supplier
				const supplierItems = items.filter(it => it.supplier_email === supplierEmail);
				const itemsDetail = supplierItems.map((item, idx) => `${idx+1}. ${item.stock_name} - Qty: ${item.quantity} ${item.unit_name || ''} - Price: Rp ${item.price_per_unit || '-'}`).join('\n');
				const emailText = `Halo ${supplierName},\n\nPurchase order ${po.order_number} untuk outlet ${po.outlet_name} telah disetujui sepenuhnya.\n\nDetail Pesanan:\n${itemsDetail}\n\nMohon segera proses dan kirimkan stok sesuai pesanan.\n\nTerima kasih.`;
				try {
					await resend.emails.send({
						from: 'delivered+autosender@resend.dev',
						to: 'notputra047@gmail.com',
						subject: `Purchase Order ${po.order_number} Approved - Please Process`,
						text: emailText,
					});
				} catch (emailError) {
					console.error('Resend email error (Supplier):', emailError);
				}
			}
		}

		return NextResponse.json(
			{ message: 'Purchase order status updated successfully.' },
			{ status: 200 }
		);
	} catch (error) {
		console.error('Approve PO API error:', error);
		return NextResponse.json(
			{ message: 'Failed to update purchase order status.' },
			{ status: 500 }
		);
	}
}
