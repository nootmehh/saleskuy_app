import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const outletId = searchParams.get('outletId');
        if (!outletId) {
            return NextResponse.json({ message: 'Missing outletId' }, { status: 400 });
        }

        // Fetch latest 5 purchase orders
        const poQuery = `
            SELECT id_purchase_order, order_number, total_value, order_date
            FROM purchase_order
            WHERE outlet_id = $1
            ORDER BY order_date DESC
            LIMIT 5
        `;
        const poRes = await pool.query(poQuery, [outletId]);
        const poActivities = poRes.rows.map((row: any) => ({
            id: row.id_purchase_order,
            type: 'Purchase Order',
            title: row.order_number,
            subtitle: `Total: Rp${Number(row.total_value).toLocaleString('id-ID')}`,
            date: row.order_date,
        }));

        // Fetch latest 5 returns
        const retQuery = `
            SELECT id_return, total_value, return_date
            FROM return_order
            WHERE id_purchase_order IN (SELECT id_purchase_order FROM purchase_order WHERE outlet_id = $1)
            ORDER BY return_date DESC
            LIMIT 5
        `;
        const retRes = await pool.query(retQuery, [outletId]);
        const retActivities = retRes.rows.map((row: any) => ({
            id: row.id_return,
            type: 'Return Order',
            title: row.id_return,
            subtitle: `Total: Rp${Number(row.total_value).toLocaleString('id-ID')}`,
            date: row.return_date,
        }));

        // Fetch latest 5 stock changes (just show latest added/edited stock)
        const stockQuery = `
            SELECT id_daftar_stok, stock_name, quantity, updated_at
            FROM daftar_stok
            WHERE id_daftar_stok IN (
                SELECT ds.id_daftar_stok FROM daftar_stok ds
                JOIN supplier s ON ds.id_supplier = s.id_supplier
                WHERE s.outlet_id = $1
            )
            ORDER BY updated_at DESC
            LIMIT 5
        `;
        const stockRes = await pool.query(stockQuery, [outletId]);
        const stockActivities = stockRes.rows.map((row: any) => ({
            id: row.id_daftar_stok,
            type: 'Stock Item',
            title: row.stock_name,
            subtitle: `Qty: ${row.quantity}`,
            date: row.updated_at,
        }));

        // Merge and sort by date desc, take top 8
        const all = [...poActivities, ...retActivities, ...stockActivities]
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 8);

        return NextResponse.json({ data: all }, { status: 200 });
    } catch (error) {
        console.error('Recent activity API error:', error);
        return NextResponse.json({ message: 'Failed to fetch recent activity.' }, { status: 500 });
    }
}
