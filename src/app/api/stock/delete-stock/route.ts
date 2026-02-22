import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function DELETE(request: NextRequest) {
	try {
		const { id } = await request.json();

		if (!id) {
			return NextResponse.json({ message: 'Stock id is required.' }, { status: 400 });
		}

		const result = await pool.query(
			`
				DELETE FROM daftar_stok
				WHERE id_daftar_stok = $1
			`,
			[id]
		);

		if (result.rowCount === 0) {
			return NextResponse.json({ message: 'Stock not found.' }, { status: 404 });
		}

		return NextResponse.json({ message: 'Stock deleted successfully.' }, { status: 200 });
	} catch (error) {
		console.error('Delete stock API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
