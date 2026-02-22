import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function POST(request: NextRequest) {
	const client = await pool.connect();

	try {
		const { id, receivedDate, imgEvidenceUrl } = await request.json();

		if (!id || !receivedDate) {
			return NextResponse.json(
				{ message: 'Purchase order ID and received date are required.' },
				{ status: 400 }
			);
		}

		await client.query('BEGIN');

		const poResult = await client.query(
			`SELECT confirmation_status
			 FROM purchase_order
			 WHERE id_purchase_order = $1
			 FOR UPDATE`,
			[id]
		);

		if (poResult.rowCount === 0) {
			await client.query('ROLLBACK');
			return NextResponse.json(
				{ message: 'Purchase order not found.' },
				{ status: 404 }
			);
		}

		if (poResult.rows[0].confirmation_status === 'Confirmed') {
			await client.query('ROLLBACK');
			return NextResponse.json(
				{ message: 'Purchase order already confirmed.' },
				{ status: 409 }
			);
		}

		await client.query(
			`UPDATE purchase_order
			 SET confirmation_status = $1,
			     received_date = $2,
			     img_evidence_url = $3,
			     updated_at = NOW()
			 WHERE id_purchase_order = $4`,
			['Confirmed', receivedDate, imgEvidenceUrl || null, id]
		);

		const itemsResult = await client.query(
			`SELECT id_daftar_stok, quantity
			 FROM purchase_order_item
			 WHERE id_purchase_order = $1`,
			[id]
		);

		for (const item of itemsResult.rows) {
			await client.query(
				`UPDATE daftar_stok
				 SET quantity = COALESCE(quantity, 0) + $1,
				     updated_at = NOW()
				 WHERE id_daftar_stok = $2`,
				[item.quantity, item.id_daftar_stok]
			);
		}

		await client.query('COMMIT');

		return NextResponse.json(
			{ message: 'Stock confirmation saved successfully.' },
			{ status: 200 }
		);
	} catch (error) {
		await client.query('ROLLBACK');
		console.error('Confirm stock API error:', error);
		return NextResponse.json(
			{ message: 'Failed to confirm stock.' },
			{ status: 500 }
		);
	} finally {
		client.release();
	}
}
