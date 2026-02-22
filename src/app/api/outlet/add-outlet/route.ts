import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { pool } from '@/libs/database';

export async function POST(request: NextRequest) {
	try {
		const { outletName, outletStatus, outletAddress } = await request.json();

		if (!outletName) {
			return NextResponse.json({ message: 'Please fill the Outlet Name.' }, { status: 400 });
		}

		if (!outletAddress) {
			return NextResponse.json({ message: 'Please fill the Outlet Address.' }, { status: 400 });
		}

		if (!outletStatus) {
			return NextResponse.json({ message: 'Please select the Outlet Status.' }, { status: 400 });
		}

		const outletId = randomUUID();

		const { rows } = await pool.query(
			`
				INSERT INTO outlet (id_outlet, outlet_name, outlet_status, outlet_address)
				VALUES ($1, $2, $3, $4)
				RETURNING id_outlet
			`,
			[outletId, outletName, outletStatus, outletAddress]
		);

		return NextResponse.json(
			{
				message: 'Outlet created successfully!',
				outletId: rows[0]?.id_outlet ?? null,
			},
			{ status: 201 }
		);
	} catch (error) {
		console.error('Add outlet API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
