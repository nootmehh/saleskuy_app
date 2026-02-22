import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import bcrypt from 'bcrypt';
import { pool } from '@/libs/database';

export async function POST(request: NextRequest) {
	try {
		const { name, role, email, outletId, password } = await request.json();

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

		if (!password) {
			return NextResponse.json({ message: 'Please fill the Password.' }, { status: 400 });
		}

		if (!outletId) {
			return NextResponse.json({ message: 'Please select the Outlet.' }, { status: 400 });
		}

		const existing = await pool.query(
			'SELECT 1 FROM users WHERE email = $1 LIMIT 1',
			[normalizedEmail]
		);

		if (existing.rowCount && existing.rowCount > 0) {
			return NextResponse.json({ message: 'Email already exists.' }, { status: 409 });
		}

		const hashedPassword = await bcrypt.hash(password, 10);
		const userId = randomUUID();

		await pool.query(
			`
				INSERT INTO users (id, username, email, password, role, outlet_id)
				VALUES ($1, $2, $3, $4, $5, $6)
			`,
			[userId, name, normalizedEmail, hashedPassword, role, outletId]
		);

		return NextResponse.json(
			{ message: 'User created successfully!', userId },
			{ status: 201 }
		);
	} catch (error) {
		console.error('Add user API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
