import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function PUT(request: NextRequest) {
	try {
		const { id, supplierName, outletId, supplierCode, supplierEmail } = await request.json();

		if (!id) {
			return NextResponse.json({ message: 'Supplier id is required.' }, { status: 400 });
		}

		if (!supplierName) {
			return NextResponse.json({ message: 'Please fill the Supplier Name.' }, { status: 400 });
		}

		if (!outletId) {
			return NextResponse.json({ message: 'Please select the Outlet.' }, { status: 400 });
		}

		if (!supplierCode) {
			return NextResponse.json({ message: 'Please fill the Supplier Code.' }, { status: 400 });
		}

		if (!supplierEmail) {
			return NextResponse.json({ message: 'Please fill the Supplier Email.' }, { status: 400 });
		}

		const normalizedEmail = String(supplierEmail).trim().toLowerCase();
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(normalizedEmail)) {
			return NextResponse.json({ message: 'Please enter a valid Supplier Email.' }, { status: 400 });
		}

		const existingCode = await pool.query(
			'SELECT 1 FROM supplier WHERE supplier_code = $1 AND id_supplier <> $2 LIMIT 1',
			[supplierCode, id]
		);

		if (existingCode.rowCount && existingCode.rowCount > 0) {
			return NextResponse.json({ message: 'Supplier Code already exists.' }, { status: 409 });
		}

		const result = await pool.query(
			`
				UPDATE supplier
				SET outlet_id = $1,
					supplier_code = $2,
					supplier_name = $3,
					supplier_email = $4
				WHERE id_supplier = $5
			`,
			[outletId, supplierCode, supplierName, normalizedEmail, id]
		);

		if (result.rowCount === 0) {
			return NextResponse.json({ message: 'Supplier not found.' }, { status: 404 });
		}

		return NextResponse.json({ message: 'Supplier updated successfully!' }, { status: 200 });
	} catch (error) {
		console.error('Edit supplier API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
