import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/libs/database';
import { Resend } from 'resend';

export async function POST(request: NextRequest) {
    const client = await pool.connect();
    try {
        const { orderNumber, outletId, issueDate, stocks, totalValue, user } = await request.json();

        // 1. Validasi input
        if (!orderNumber || !issueDate || !Array.isArray(stocks) || stocks.length === 0) {
            return NextResponse.json(
                { message: 'Invalid request. Order number, issue date, and at least one stock item are required.' },
                { status: 400 }
            );
        }

        await client.query('BEGIN');

        // 2. Ambil Nama Outlet untuk keperluan Email
        const outletQuery = `SELECT outlet_name FROM outlet WHERE id_outlet = $1`;
            let outletName = outletId;
            try {
                const outletQuery = `SELECT outlet_name FROM outlet WHERE id_outlet = $1`;
                const outletResult = await client.query(outletQuery, [outletId]);
                if (outletResult.rows[0]?.outlet_name) outletName = outletResult.rows[0].outlet_name;
            } catch {}
        // 3. Generate ID & Insert Purchase Order
        const poId = `PO-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
        const insertPOQuery = `
            INSERT INTO purchase_order (
                id_purchase_order, outlet_id, order_number, total_value, 
                order_date, po_status, confirmation_status
            ) VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id_purchase_order
        `;

        const poResult = await client.query(insertPOQuery, [
            poId, outletId || null, orderNumber, totalValue || 0,
            issueDate, 'Waiting Approval 1', null
        ]);

        const createdPOId = poResult.rows[0].id_purchase_order;

        // 4. Insert Items & Persiapkan baris teks untuk Email
        let stockListText = '';
        for (let i = 0; i < stocks.length; i++) {
            const stock = stocks[i];
            let stockName = stock.stock_name;
            let price = stock.price_per_unit;
            // If missing, fetch from DB
            if (!stockName || !price) {
                const stockRes = await client.query(
                    'SELECT stock_name, price_per_unit FROM daftar_stok WHERE id_daftar_stok = $1',
                    [stock.id_daftar_stok]
                );
                if (stockRes.rows[0]) {
                    stockName = stockName || stockRes.rows[0].stock_name;
                    price = price || stockRes.rows[0].price_per_unit;
                }
            }
            const qty = stock.quantity || 0;
            const subtotal = qty * (price || 0);
            stockListText += `${i + 1}. ${stockName} - Qty: ${qty} - Subtotal: Rp ${subtotal.toLocaleString('id-ID')}\n`;
            // Insert item
            const itemId = `POI-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
            await client.query(
                `INSERT INTO purchase_order_item (id_po_item, id_purchase_order, id_daftar_stok, quantity) VALUES ($1, $2, $3, $4)`,
                [itemId, createdPOId, stock.id_daftar_stok, stock.quantity]
            );
        }

        // 5. Query Kepala Purchasing
        const kepalaResult = await client.query(
            `SELECT username, email FROM users WHERE outlet_id = $1 AND role = 'Kepala Purchasing'`,
            [outletId]
        );
        const kepalaList = kepalaResult.rows;

        // 6. Kirim Email (Hanya jika Requester adalah Staf Purchasing)
        if (kepalaList.length > 0 && user?.role === 'Staf Purchasing') {
            const resend = new Resend(process.env.RESEND_API_KEY);
            const orderDetails = `
Order Number: ${orderNumber}
Outlet Name: ${outletName}
Issue Date: ${issueDate}
Total Value: Rp ${totalValue.toLocaleString('id-ID')}

Products:
${stockListText}
            `;

            for (const kepala of kepalaList) {
                const emailText = `Halo ${kepala.username} (Kepala Purchasing),\n\nPurchase order baru telah diterbitkan oleh ${user.username} (Staf Purchasing) untuk outlet ${outletName}.\n\n${orderDetails}\n\nSilakan buka aplikasi Saleskuy untuk melakukan approval.\n\nTerima kasih.`;
                
                try {
                    await resend.emails.send({
                        from: 'delivered+autosender@resend.dev',
                        to: kepala.email,
                        subject: `Approval Needed: PO ${orderNumber} - ${outletName}`,
                        text: emailText,
                    });
                } catch (e) {
                    console.error('Email failed:', e);
                }
            }
        }

        await client.query('COMMIT');

        return NextResponse.json(
            { message: 'Purchase order created successfully!', data: { id_purchase_order: createdPOId } },
            { status: 201 }
        );

    } catch (error: any) {
        await client.query('ROLLBACK');
        console.error('API error:', error);
        
        const status = error.code === '23505' ? 409 : 500;
        const msg = error.code === '23505' ? 'Order number already exists.' : 'Failed to create PO.';
        
        return NextResponse.json({ message: msg }, { status });
    } finally {
        client.release();
    }
}