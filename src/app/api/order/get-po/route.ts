import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const search = searchParams.get('search') || '';
		const outletId = searchParams.get('outletId') || '';
		const status = searchParams.get('status') || '';

		let query = `
			SELECT 
				po.id_purchase_order,
				po.order_number,
				po.total_value,
				po.order_date,
				po.po_status,
				po.confirmation_status,
				o.outlet_name
			FROM purchase_order po
			LEFT JOIN outlet o ON po.outlet_id = o.id_outlet
			WHERE 1=1
		`;

		const values: any[] = [];

		// Filter berdasarkan pencarian order_number
		if (search) {
			values.push(`%${search}%`);
			query += ` AND po.order_number ILIKE $${values.length}`;
		}

		// Filter berdasarkan outlet
		if (outletId && outletId !== 'All outlet') {
			values.push(outletId);
			query += ` AND po.outlet_id = $${values.length}`;
		}

		// Filter berdasarkan status
		if (status && status !== 'All status') {
			values.push(status);
			query += ` AND po.po_status = $${values.length}`;
		}

		query += ` ORDER BY po.order_date DESC, po.created_at DESC`;

		const result = await pool.query(query, values);

		return NextResponse.json(
			{
				message: 'Purchase orders fetched successfully',
				data: result.rows,
			},
			{ status: 200 }
		);
	} catch (error) {
		console.error('Get PO API error:', error);
		return NextResponse.json(
			{ message: 'Failed to fetch purchase orders' },
			{ status: 500 }
		);
	}
}
