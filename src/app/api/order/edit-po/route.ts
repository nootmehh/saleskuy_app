import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function PUT(request: NextRequest) {
	const client = await pool.connect();
	
	try {
		const { id, orderNumber, outletId, issueDate, stocks, totalValue } = await request.json();

		// Validasi input
		if (!id || !orderNumber || !issueDate || !Array.isArray(stocks) || stocks.length === 0) {
			return NextResponse.json(
				{ message: 'Invalid request. ID, order number, issue date, and at least one stock item are required.' },
				{ status: 400 }
			);
		}

		// Validasi bahwa semua stock memiliki quantity > 0
		const invalidStocks = stocks.filter(s => !s.quantity || s.quantity <= 0);
		if (invalidStocks.length > 0) {
			return NextResponse.json(
				{ message: 'All stock items must have a quantity greater than 0.' },
				{ status: 400 }
			);
		}

		await client.query('BEGIN');

		// Check if PO exists
		const checkQuery = await client.query(
			'SELECT id_purchase_order FROM purchase_order WHERE id_purchase_order = $1',
			[id]
		);

		if (checkQuery.rows.length === 0) {
			await client.query('ROLLBACK');
			return NextResponse.json(
				{ message: 'Purchase order not found.' },
				{ status: 404 }
			);
		}

		// Update purchase order
		const updatePOQuery = `
			UPDATE purchase_order 
			SET 
				order_number = $1,
				outlet_id = $2,
				total_value = $3,
				order_date = $4,
				updated_at = NOW()
			WHERE id_purchase_order = $5
			RETURNING id_purchase_order
		`;

		await client.query(updatePOQuery, [
			orderNumber,
			outletId || null,
			totalValue || 0,
			issueDate,
			id
		]);

		// Delete existing items
		await client.query(
			'DELETE FROM purchase_order_item WHERE id_purchase_order = $1',
			[id]
		);

		// Insert new items
		for (const stock of stocks) {
			const itemId = `POI-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
			
			const insertItemQuery = `
				INSERT INTO purchase_order_item (
					id_po_item,
					id_purchase_order,
					id_daftar_stok,
					quantity
				) VALUES ($1, $2, $3, $4)
			`;

			await client.query(insertItemQuery, [
				itemId,
				id,
				stock.id_daftar_stok,
				stock.quantity
			]);
		}

		await client.query('COMMIT');

		return NextResponse.json(
			{ 
				message: 'Purchase order updated successfully!',
				data: { id_purchase_order: id }
			},
			{ status: 200 }
		);

	} catch (error: any) {
		await client.query('ROLLBACK');
		console.error('Edit PO API error:', error);

		// Check for unique constraint violation
		if (error.code === '23505') {
			return NextResponse.json(
				{ message: 'Order number already exists. Please use a different order number.' },
				{ status: 409 }
			);
		}

		// Check for foreign key violation
		if (error.code === '23503') {
			return NextResponse.json(
				{ message: 'Invalid outlet or stock reference.' },
				{ status: 400 }
			);
		}

		return NextResponse.json(
			{ message: 'Failed to update purchase order. Please try again.' },
			{ status: 500 }
		);
	} finally {
		client.release();
	}
}
