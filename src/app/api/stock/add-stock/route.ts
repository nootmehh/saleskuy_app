import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { pool } from '@/libs/database';

export async function POST(request: NextRequest) {
	try {
		const { stockName, supplierId, pricePerUnit, unitName, minStockReminder } = await request.json();

		if (!stockName) {
			return NextResponse.json({ message: 'Please fill the Stock Name.' }, { status: 400 });
		}

		if (!supplierId) {
			return NextResponse.json({ message: 'Please select the Supplier.' }, { status: 400 });
		}

		if (pricePerUnit === undefined || pricePerUnit === null || pricePerUnit === '') {
			return NextResponse.json({ message: 'Please fill the Price per Unit.' }, { status: 400 });
		}

		const parsedPrice = Number(pricePerUnit);
		if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
			return NextResponse.json({ message: 'Please enter a valid Price per Unit.' }, { status: 400 });
		}

		if (!unitName) {
			return NextResponse.json({ message: 'Please fill the Unit Name.' }, { status: 400 });
		}

		if (minStockReminder === undefined || minStockReminder === null || minStockReminder === '') {
			return NextResponse.json({ message: 'Please fill the Min Stock Reminder.' }, { status: 400 });
		}

		const parsedMinStock = Number(minStockReminder);
		if (Number.isNaN(parsedMinStock) || parsedMinStock < 0) {
			return NextResponse.json({ message: 'Please enter a valid Min Stock Reminder.' }, { status: 400 });
		}

		const stockId = randomUUID();

		await pool.query(
			`
				INSERT INTO daftar_stok (id_daftar_stok, id_supplier, stock_name, quantity, min_stock_reminder, unit_name, price_per_unit)
				VALUES ($1, $2, $3, $4, $5, $6, $7)
			`,
			[stockId, supplierId, stockName, 0, parsedMinStock, unitName, parsedPrice]
		);

		return NextResponse.json(
			{ message: 'Stock created successfully!', stockId },
			{ status: 201 }
		);
	} catch (error) {
		console.error('Add stock API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
