import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const search = searchParams.get('search')?.trim() || '';
		const supplierId = searchParams.get('supplierId')?.trim() || '';
		const outletId = searchParams.get('outletId')?.trim() || '';

		const conditions: string[] = [];
		const values: Array<string> = [];

		if (search) {
			values.push(`%${search}%`);
			conditions.push(
				`(daftar_stok.stock_name ILIKE $${values.length} OR supplier.supplier_name ILIKE $${values.length})`
			);
		}

		if (supplierId) {
			values.push(supplierId);
			conditions.push(`daftar_stok.id_supplier = $${values.length}`);
		}

		if (outletId) {
			values.push(outletId);
			conditions.push(`supplier.outlet_id = $${values.length}`);
		}

		const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

		const { rows } = await pool.query(
			`
				SELECT
					daftar_stok.id_daftar_stok,
					daftar_stok.stock_name,
					daftar_stok.quantity,
					daftar_stok.min_stock_reminder,
					daftar_stok.price_per_unit,
					daftar_stok.unit_name,
					supplier.supplier_name
				FROM daftar_stok
				LEFT JOIN supplier ON supplier.id_supplier = daftar_stok.id_supplier
				${whereClause}
				ORDER BY daftar_stok.created_at DESC
			`,
			values
		);

		return NextResponse.json({ data: rows }, { status: 200 });
	} catch (error) {
		console.error('Get stock API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
