import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function PUT(request: NextRequest) {
	try {
		const { id, stockName, supplierId, pricePerUnit, unitName, minStockReminder } = await request.json();

		if (!id) {
			return NextResponse.json({ message: 'Stock id is required.' }, { status: 400 });
		}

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

		const result = await pool.query(
			`
				UPDATE daftar_stok
				SET id_supplier = $1,
					stock_name = $2,
					min_stock_reminder = $3,
					unit_name = $4,
					price_per_unit = $5
				WHERE id_daftar_stok = $6
			`,
			[supplierId, stockName, parsedMinStock, unitName, parsedPrice, id]
		);

		if (result.rowCount === 0) {
			return NextResponse.json({ message: 'Stock not found.' }, { status: 404 });
		}

		return NextResponse.json({ message: 'Stock updated successfully!' }, { status: 200 });
	} catch (error) {
		console.error('Edit stock API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
