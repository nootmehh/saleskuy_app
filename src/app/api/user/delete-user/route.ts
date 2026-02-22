import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function DELETE(request: NextRequest) {
	try {
		const { id } = await request.json();

		if (!id) {
			return NextResponse.json({ message: 'User id is required.' }, { status: 400 });
		}

		const result = await pool.query(
			`
				DELETE FROM users
				WHERE id = $1
			`,
			[id]
		);

		if (result.rowCount === 0) {
			return NextResponse.json({ message: 'User not found.' }, { status: 404 });
		}

		return NextResponse.json({ message: 'User deleted successfully.' }, { status: 200 });
	} catch (error) {
		console.error('Delete user API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
