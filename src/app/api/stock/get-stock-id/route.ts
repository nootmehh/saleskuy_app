import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const id = searchParams.get('id')?.trim();

		if (!id) {
			return NextResponse.json({ message: 'Stock id is required.' }, { status: 400 });
		}

		const { rows } = await pool.query(
			`
				SELECT id_daftar_stok, id_supplier, stock_name, quantity, min_stock_reminder, unit_name, price_per_unit
				FROM daftar_stok
				WHERE id_daftar_stok = $1
				LIMIT 1
			`,
			[id]
		);

		const stock = rows[0];
		if (!stock) {
			return NextResponse.json({ message: 'Stock not found.' }, { status: 404 });
		}

		return NextResponse.json({ data: stock }, { status: 200 });
	} catch (error) {
		console.error('Get stock by id API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
