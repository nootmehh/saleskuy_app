import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { pool } from '@/libs/database';

export async function POST(request: NextRequest) {
	try {
		const { supplierName, outletId, supplierCode, supplierEmail } = await request.json();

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
			'SELECT 1 FROM supplier WHERE supplier_code = $1 LIMIT 1',
			[supplierCode]
		);

		if (existingCode.rowCount && existingCode.rowCount > 0) {
			return NextResponse.json({ message: 'Supplier Code already exists.' }, { status: 409 });
		}

		const supplierId = randomUUID();

		await pool.query(
			`
				INSERT INTO supplier (id_supplier, outlet_id, supplier_code, supplier_name, supplier_email)
				VALUES ($1, $2, $3, $4, $5)
			`,
			[supplierId, outletId, supplierCode, supplierName, normalizedEmail]
		);

		return NextResponse.json(
			{ message: 'Supplier created successfully!', supplierId },
			{ status: 201 }
		);
	} catch (error) {
		console.error('Add supplier API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
