import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const search = searchParams.get('search')?.trim() || '';
		const status = searchParams.get('status')?.trim() || '';

		const conditions: string[] = [];
		const values: Array<string> = [];

		if (search) {
			values.push(`%${search}%`);
			conditions.push(`outlet_name ILIKE $${values.length}`);
		}

		if (status) {
			values.push(status);
			conditions.push(`outlet_status = $${values.length}`);
		}

		const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

		const { rows } = await pool.query(
			`
				SELECT id_outlet, outlet_name, outlet_address, outlet_status
				FROM outlet
				${whereClause}
				ORDER BY created_at DESC
			`,
			values
		);

		return NextResponse.json({ data: rows }, { status: 200 });
	} catch (error) {
		console.error('Get outlet API error:', error);
		return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
	}
}
