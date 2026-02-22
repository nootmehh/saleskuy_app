import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function PUT(request: NextRequest) {
	try {
		const { id, outletName, outletStatus, outletAddress } = await request.json();

		if (!id) {
			return NextResponse.json({ message: 'Outlet id is required.' }, { status: 400 });
		}

		if (!outletName) {
			return NextResponse.json({ message: 'Please fill the Outlet Name.' }, { status: 400 });
		}

		if (!outletAddress) {
			return NextResponse.json({ message: 'Please fill the Outlet Address.' }, { status: 400 });
		}

		if (!outletStatus) {
			return NextResponse.json({ message: 'Please select the Outlet Status.' }, { status: 400 });
		}

		const result = await pool.query(
			`
				UPDATE outlet
				SET outlet_name = $1,
						outlet_status = $2,
						outlet_address = $3
				WHERE id_outlet = $4
			`,
			[outletName, outletStatus, outletAddress, id]
		);

		if (result.rowCount === 0) {
			return NextResponse.json({ message: 'Outlet not found.' }, { status: 404 });
		}

		return NextResponse.json({ message: 'Outlet updated successfully!' }, { status: 200 });
	} catch (error) {
		console.error('Edit outlet API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
