import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const id = searchParams.get('id')?.trim();

		if (!id) {
			return NextResponse.json({ message: 'Supplier id is required.' }, { status: 400 });
		}

		const { rows } = await pool.query(
			`
				SELECT id_supplier, outlet_id, supplier_code, supplier_name, supplier_email
				FROM supplier
				WHERE id_supplier = $1
				LIMIT 1
			`,
			[id]
		);

		const supplier = rows[0];
		if (!supplier) {
			return NextResponse.json({ message: 'Supplier not found.' }, { status: 404 });
		}

		return NextResponse.json({ data: supplier }, { status: 200 });
	} catch (error) {
		console.error('Get supplier by id API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
