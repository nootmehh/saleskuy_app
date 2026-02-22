import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';
import { Resend } from 'resend';

export async function POST(request: NextRequest) {
    try {
        const { returnId, action } = await request.json();
        if (!returnId || !action) {
            return NextResponse.json({ message: 'Missing parameters.' }, { status: 400 });
        }

        // Get return items and PO id
        const returnDetailRes = await pool.query(
            `SELECT id_purchase_order FROM return_order WHERE id_return = $1`,
            [returnId]
        );
        if (returnDetailRes.rows.length === 0) {
            return NextResponse.json({ message: 'Return not found.' }, { status: 404 });
        }
        const poId = returnDetailRes.rows[0].id_purchase_order;

        const itemsRes = await pool.query(
            `SELECT id_daftar_stok, quantity FROM return_item WHERE id_return = $1`,
            [returnId]
        );
        const items = itemsRes.rows;

        if (action === 'approve') {
            // Only update status
            await pool.query(
                `UPDATE return_order SET return_status = 'Approved' WHERE id_return = $1`,
                [returnId]
            );

            // Fetch stock_name and price_per_unit for each item
            let itemsDetail = '';
            let totalValue = 0;
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                const stockRes = await pool.query(
                    'SELECT stock_name, price_per_unit FROM daftar_stok WHERE id_daftar_stok = $1',
                    [item.id_daftar_stok]
                );
                const stockName = stockRes.rows[0]?.stock_name || item.id_daftar_stok;
                const price = stockRes.rows[0]?.price_per_unit || 0;
                const subtotal = price * item.quantity;
                totalValue += subtotal;
                itemsDetail += `${i + 1}. ${stockName} - Qty: ${item.quantity} - Value: Rp ${subtotal.toLocaleString('id-ID')}\n`;
            }
            // Send email to supplier (notputra047@gmail.com)
            const resend = new Resend(process.env.RESEND_API_KEY);
            const emailText = `Halo Supplier,\n\nReturn order telah disetujui. Berikut detail barang yang dikembalikan:\n\n${itemsDetail}\nTotal Value: Rp ${totalValue.toLocaleString('id-ID')}\n\nTerima kasih.`;
            try {
                await resend.emails.send({
                    from: 'delivered+autosender@resend.dev',
                    to: 'notputra047@gmail.com',
                    subject: 'Return Order Approved - Detail Barang Dikembalikan',
                    text: emailText,
                });
            } catch (e) {
                console.error('Email failed:', e);
            }
        } else if (action === 'reject') {
            // Update status and add back returned quantity to daftar_stok
            await pool.query(
                `UPDATE return_order SET return_status = 'Rejected' WHERE id_return = $1`,
                [returnId]
            );
            for (const item of items) {
                await pool.query(
                    `UPDATE daftar_stok SET quantity = quantity + $1 WHERE id_daftar_stok = $2`,
                    [item.quantity, item.id_daftar_stok]
                );
            }
        } else {
            return NextResponse.json({ message: 'Invalid action.' }, { status: 400 });
        }

        return NextResponse.json({ message: 'Success' }, { status: 200 });
    } catch (error) {
        console.error('Failed to process approval:', error);
        return NextResponse.json({ message: 'Failed to process approval.' }, { status: 500 });
    }
}
