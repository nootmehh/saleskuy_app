import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function DELETE(request: NextRequest) {
	try {
		const { id } = await request.json();

		if (!id) {
			return NextResponse.json({ message: 'Supplier id is required.' }, { status: 400 });
		}

		const result = await pool.query(
			`
				DELETE FROM supplier
				WHERE id_supplier = $1
			`,
			[id]
		);

		if (result.rowCount === 0) {
			return NextResponse.json({ message: 'Supplier not found.' }, { status: 404 });
		}

		return NextResponse.json({ message: 'Supplier deleted successfully.' }, { status: 200 });
	} catch (error) {
		console.error('Delete supplier API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
