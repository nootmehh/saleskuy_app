import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const id = searchParams.get('id')?.trim();

		if (!id) {
			return NextResponse.json({ message: 'Outlet id is required.' }, { status: 400 });
		}

		const { rows } = await pool.query(
			`
				SELECT id_outlet, outlet_name, outlet_status, outlet_address
				FROM outlet
				WHERE id_outlet = $1
			`,
			[id]
		);

		if (rows.length === 0) {
			return NextResponse.json({ message: 'Outlet not found.' }, { status: 404 });
		}

		return NextResponse.json({ data: rows[0] }, { status: 200 });
	} catch (error) {
		console.error('Get outlet by id API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
