import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function DELETE(request: NextRequest) {
	const client = await pool.connect();
	
	try {
		const { id } = await request.json();

		if (!id) {
			return NextResponse.json(
				{ message: 'Purchase order ID is required.' },
				{ status: 400 }
			);
		}

		await client.query('BEGIN');

		// First, delete associated purchase order items
		await client.query(
			'DELETE FROM purchase_order_item WHERE id_purchase_order = $1',
			[id]
		);

		// Then, delete the purchase order
		const result = await client.query(
			'DELETE FROM purchase_order WHERE id_purchase_order = $1 RETURNING id_purchase_order',
			[id]
		);

		if (result.rowCount === 0) {
			await client.query('ROLLBACK');
			return NextResponse.json(
				{ message: 'Purchase order not found.' },
				{ status: 404 }
			);
		}

		await client.query('COMMIT');

		return NextResponse.json(
			{ message: 'Purchase order deleted successfully!' },
			{ status: 200 }
		);
	} catch (error: any) {
		await client.query('ROLLBACK');
		console.error('Delete PO API error:', error);

		return NextResponse.json(
			{ message: 'Failed to delete purchase order. Please try again.' },
			{ status: 500 }
		);
	} finally {
		client.release();
	}
}
