import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const id = searchParams.get('id');

		if (!id) {
			return NextResponse.json(
				{ message: 'Purchase order ID is required.' },
				{ status: 400 }
			);
		}

		// Fetch purchase order
		const poQuery = `
			SELECT 
				po.id_purchase_order,
				po.outlet_id,
				po.order_number,
				po.total_value,
				po.order_date,
				po.received_date,
				po.po_status,
				po.confirmation_status,
				po.img_evidence_url,
				o.outlet_name
			FROM purchase_order po
			LEFT JOIN outlet o ON po.outlet_id = o.id_outlet
			WHERE po.id_purchase_order = $1
		`;

		const poResult = await pool.query(poQuery, [id]);

		if (poResult.rows.length === 0) {
			return NextResponse.json(
				{ message: 'Purchase order not found.' },
				{ status: 404 }
			);
		}

		// Fetch purchase order items with stock details
		const itemsQuery = `
			SELECT 
				poi.id_po_item,
				poi.id_daftar_stok,
				poi.quantity,
				ds.stock_name,
				ds.price_per_unit,
				ds.unit_name,
				s.supplier_name
			FROM purchase_order_item poi
			LEFT JOIN daftar_stok ds ON poi.id_daftar_stok = ds.id_daftar_stok
			LEFT JOIN supplier s ON ds.id_supplier = s.id_supplier
			WHERE poi.id_purchase_order = $1
		`;

		const itemsResult = await pool.query(itemsQuery, [id]);

		const data = {
			...poResult.rows[0],
			items: itemsResult.rows,
		};

		return NextResponse.json(
			{
				message: 'Purchase order fetched successfully',
				data,
			},
			{ status: 200 }
		);
	} catch (error) {
		console.error('Get PO by ID API error:', error);
		return NextResponse.json(
			{ message: 'Failed to fetch purchase order' },
			{ status: 500 }
		);
	}
}
