import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');
        const outletId = searchParams.get('outletId');
        const status = searchParams.get('status');
        const search = searchParams.get('search');

        if (id) {
            // Fetch single return with items
            const detailQuery = `
                SELECT r.id_return, r.id_purchase_order, r.total_value, r.return_date, r.return_status, r.reason, r.img_evidence_url,
                       po.order_number, po.outlet_id
                FROM return_order r
                JOIN purchase_order po ON po.id_purchase_order = r.id_purchase_order
                WHERE r.id_return = $1
            `;
            const detailResult = await pool.query(detailQuery, [id]);
            if (detailResult.rows.length === 0) {
                return NextResponse.json({ message: 'Return not found.' }, { status: 404 });
            }
            const returnDetail = detailResult.rows[0];

            // Fetch items for this return
            const itemsQuery = `
                SELECT ri.id_return_item, ds.stock_name, ri.quantity, ds.unit_name, (ri.quantity * ds.price_per_unit) AS amount
                FROM return_item ri
                JOIN daftar_stok ds ON ds.id_daftar_stok = ri.id_daftar_stok
                WHERE ri.id_return = $1
            `;
            const itemsResult = await pool.query(itemsQuery, [id]);
            returnDetail.items = itemsResult.rows;

            return NextResponse.json({ data: returnDetail }, { status: 200 });
        }

        // List mode (no id)
        let query = `
            SELECT r.id_return, r.id_purchase_order, r.total_value, r.return_date, r.return_status, r.reason, r.img_evidence_url,
                   po.order_number, po.outlet_id
            FROM return_order r
            JOIN purchase_order po ON po.id_purchase_order = r.id_purchase_order
            WHERE 1=1
        `;
        const params: any[] = [];

        if (outletId && outletId !== 'All outlet') {
            query += ` AND po.outlet_id = $${params.length + 1}`;
            params.push(outletId);
        }
        if (status && status !== 'All status') {
            query += ` AND r.return_status = $${params.length + 1}`;
            params.push(status);
        }
        if (search) {
            query += ` AND po.order_number ILIKE $${params.length + 1}`;
            params.push(`%${search}%`);
        }
        query += ' ORDER BY r.return_date DESC';

        const result = await pool.query(query, params);
        return NextResponse.json({ data: result.rows }, { status: 200 });
    } catch (error) {
        console.error('Failed to fetch return requests:', error);
        return NextResponse.json({ message: 'Failed to fetch return requests.' }, { status: 500 });
    }
}
