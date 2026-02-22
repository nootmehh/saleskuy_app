// src/app/api/auth/login/route.ts

import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { pool } from '@/libs/database';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ message: 'Email and password are required' }, { status: 400 });
    }

    const { rows } = await pool.query(
      `
        SELECT
          u.id, u.username, u.email, u.password, u.role, u.outlet_id,
          o.id_outlet, o.outlet_name, o.outlet_status, o.outlet_address
        FROM users u
        LEFT JOIN outlet o ON u.outlet_id = o.id_outlet
        WHERE u.email = $1
      `,
      [email]
    );

    const users = rows as any[];
    const user = users[0];

    if (!user) {
      return NextResponse.json({ message: 'User not found' }, { status: 401 });
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);

    if (!isPasswordMatch) {
      return NextResponse.json({ message: 'Wrong password' }, { status: 401 });
    }

    return NextResponse.json(
      {
        message: 'Login successful',
        user: {
          id: user.id,
          name: user.username,
          email: user.email,
          role: user.role,
          outletId: user.outlet_id || null,
          outlet: user.outlet_id
            ? {
                id: user.id_outlet,
                name: user.outlet_name,
                status: user.outlet_status,
                address: user.outlet_address,
              }
            : null,
        },
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('Login API error:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
