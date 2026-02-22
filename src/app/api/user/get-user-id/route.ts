import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const id = searchParams.get('id')?.trim();

		if (!id) {
			return NextResponse.json({ message: 'User id is required.' }, { status: 400 });
		}

		const { rows } = await pool.query(
			`
				SELECT id, username, email, role, outlet_id
				FROM users
				WHERE id = $1
				LIMIT 1
			`,
			[id]
		);

		const user = rows[0];
		if (!user) {
			return NextResponse.json({ message: 'User not found.' }, { status: 404 });
		}

		return NextResponse.json({ data: user }, { status: 200 });
	} catch (error) {
		console.error('Get user by id API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
