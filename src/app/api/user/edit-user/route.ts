import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { pool } from '@/libs/database';

export async function PUT(request: NextRequest) {
	try {
		const { id, name, role, email, outletId, password } = await request.json();

		if (!id) {
			return NextResponse.json({ message: 'User id is required.' }, { status: 400 });
		}

		if (!name) {
			return NextResponse.json({ message: 'Please fill the Name.' }, { status: 400 });
		}

		if (!role || role === 'All role') {
			return NextResponse.json({ message: 'Please select the Role.' }, { status: 400 });
		}

		if (!email) {
			return NextResponse.json({ message: 'Please fill the Email.' }, { status: 400 });
		}

		const normalizedEmail = String(email).trim().toLowerCase();
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(normalizedEmail)) {
			return NextResponse.json({ message: 'Please enter a valid Email.' }, { status: 400 });
		}

		if (!outletId) {
			return NextResponse.json({ message: 'Please select the Outlet.' }, { status: 400 });
		}

		const existing = await pool.query(
			'SELECT 1 FROM users WHERE email = $1 AND id <> $2 LIMIT 1',
			[normalizedEmail, id]
		);

		if (existing.rowCount && existing.rowCount > 0) {
			return NextResponse.json({ message: 'Email already exists.' }, { status: 409 });
		}

		if (password) {
			const hashedPassword = await bcrypt.hash(password, 10);
			const result = await pool.query(
				`
					UPDATE users
					SET username = $1,
							email = $2,
							password = $3,
							role = $4,
							outlet_id = $5
					WHERE id = $6
				`,
				[name, normalizedEmail, hashedPassword, role, outletId, id]
			);

			if (result.rowCount === 0) {
				return NextResponse.json({ message: 'User not found.' }, { status: 404 });
			}
		} else {
			const result = await pool.query(
				`
					UPDATE users
					SET username = $1,
							email = $2,
							role = $3,
							outlet_id = $4
					WHERE id = $5
				`,
				[name, normalizedEmail, role, outletId, id]
			);

			if (result.rowCount === 0) {
				return NextResponse.json({ message: 'User not found.' }, { status: 404 });
			}
		}

		return NextResponse.json({ message: 'User updated successfully!' }, { status: 200 });
	} catch (error) {
		console.error('Edit user API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
