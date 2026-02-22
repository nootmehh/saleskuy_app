import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const search = searchParams.get('search')?.trim() || '';
		const outletId = searchParams.get('outletId')?.trim() || '';

		const conditions: string[] = [];
		const values: Array<string> = [];

		if (search) {
			values.push(`%${search}%`);
			conditions.push(
				`(supplier_name ILIKE $${values.length} OR supplier_code ILIKE $${values.length} OR supplier_email ILIKE $${values.length} OR outlet.outlet_name ILIKE $${values.length})`
			);
		}

		if (outletId && outletId !== 'All outlet') {
			values.push(outletId);
			conditions.push(`outlet_id = $${values.length}`);
		}

		const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

		const { rows } = await pool.query(
			`
				SELECT
					supplier.id_supplier,
					supplier.outlet_id,
					supplier.supplier_code,
					supplier.supplier_name,
					supplier.supplier_email,
					outlet.outlet_name
				FROM supplier
				LEFT JOIN outlet ON outlet.id_outlet = supplier.outlet_id
				${whereClause}
				ORDER BY supplier.created_at DESC
			`,
			values
		);

		return NextResponse.json({ data: rows }, { status: 200 });
	} catch (error) {
		console.error('Get supplier API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
