import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const outletId = searchParams.get('outletId')?.trim();
    const search = searchParams.get('search')?.trim() || '';
    const role = searchParams.get('role')?.trim() || '';

    const conditions: string[] = [];
    const values: string[] = [];

    if (outletId) {
      values.push(outletId);
      conditions.push(`u.outlet_id = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(u.username ILIKE $${values.length} OR u.email ILIKE $${values.length})`);
    }

    if (role) {
      values.push(role);
      conditions.push(`u.role = $${values.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `
        SELECT u.id, u.username, u.email, u.role, o.outlet_name
        FROM users u
        LEFT JOIN outlet o ON u.outlet_id = o.id_outlet
        ${whereClause}
        ORDER BY u.username ASC
      `,
      values
    );

    return NextResponse.json({ data: rows }, { status: 200 });
  } catch (error) {
    console.error('Get users API error:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
