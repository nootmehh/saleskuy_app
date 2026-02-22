'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CustomButton } from './ui/customButton';

interface POItem {
    id_po_item: string;
    id_daftar_stok: string;
    quantity: number;
    stock_name: string;
    price_per_unit: number;
    unit_name: string;
    supplier_name: string;
}

interface PODetail {
    id_purchase_order: string;
    order_number: string;
    total_value: number;
    order_date: string;
    received_date: string | null;
    po_status: string;
    confirmation_status: string | null;
    outlet_id: string | null;
    outlet_name: string | null;
    items: POItem[];
}

interface ViewDetailPOModalProps {
    isOpen: boolean;
    onClose: () => void;
    poId: string | null;
}

export default function ViewDetailPOModal({ isOpen, onClose, poId }: ViewDetailPOModalProps) {
    const [loading, setLoading] = useState(false);
    const [poDetail, setPODetail] = useState<PODetail | null>(null);

    useEffect(() => {
        const fetchPODetail = async () => {
            if (!poId || !isOpen) return;

            try {
                setLoading(true);
                const response = await fetch(`/api/order/get-po-id?id=${poId}`);
                const result = await response.json();

                if (response.ok && result.data) {
                    setPODetail(result.data);
                } else {
                    alert(result.message || 'Failed to fetch purchase order details.');
                    onClose();
                }
            } catch (error) {
                console.error('Error fetching PO details:', error);
                alert('An error occurred while fetching purchase order details.');
                onClose();
            } finally {
                setLoading(false);
            }
        };

        fetchPODetail();
    }, [poId, isOpen, onClose]);

    const formatDate = (dateString: string | null) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    const formatPrice = (value: number | string | null | undefined) => {
        if (value === null || value === undefined || value === '') return '-';
        const numericValue = typeof value === 'string' ? Number(value) : value;
        if (Number.isNaN(numericValue)) return '-';
        return new Intl.NumberFormat('id-ID').format(numericValue);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="bg-white-1 rounded-2xl shadow-lg w-full max-w-3xl max-h-[90vh] flex flex-col">
                {/* Header */}
                <div className="flex justify-between items-center px-6 py-4 border-b border-white-3">
                    <h2 className="text-lg font-semibold text-primary-blue">Purchase Order Details</h2>
                    <button
                        onClick={onClose}
                        className="text-grey-desc hover:text-grey-2 transition-colors"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-6 py-4">
                    {loading ? (
                        <div className="text-center py-8 text-grey-desc">Loading purchase order details...</div>
                    ) : poDetail ? (
                        <div className="flex flex-col gap-6">
                            {/* Order Information */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-grey-desc">Order Number</label>
                                    <p className="text-sm font-semibold text-grey-2">{poDetail.order_number}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-grey-desc">Date Issue</label>
                                    <p className="text-sm font-semibold text-grey-2">{formatDate(poDetail.order_date)}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-grey-desc">Status</label>
                                    <p className="text-sm font-semibold text-grey-2">{poDetail.po_status || '-'}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-grey-desc">Confirmation Status</label>
                                    <p className="text-sm font-semibold text-grey-2">{poDetail.confirmation_status || '-'}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-grey-desc">Received Date</label>
                                    <p className="text-sm font-semibold text-grey-2">{formatDate(poDetail.received_date)}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-grey-desc">Outlet</label>
                                    <p className="text-sm font-semibold text-grey-2">{poDetail.outlet_name || 'All Outlets'}</p>
                                </div>
                            </div>

                            <div className="h-px bg-white-3"></div>

                            {/* Item List */}
                            <div className="flex flex-col gap-3">
                                <h3 className="text-sm font-semibold text-primary-orange uppercase">Order Items</h3>
                                
                                <div className="max-h-64 overflow-y-auto border border-white-3 rounded-lg">
                                    <table className="w-full">
                                        <thead className="bg-white-2 sticky top-0">
                                            <tr>
                                                <th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">No.</th>
                                                <th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Stock Name</th>
                                                <th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Quantity</th>
                                                <th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Unit</th>
                                                <th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Price/Unit (Rp)</th>
                                                <th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Total (Rp)</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {poDetail.items.length > 0 ? (
                                                poDetail.items.map((item, index) => (
                                                    <tr key={item.id_po_item} className="border-t border-white-3">
                                                        <td className="px-3 py-3 text-sm text-grey-2">{index + 1}.</td>
                                                        <td className="px-3 py-3 text-sm text-grey-2">{item.stock_name}</td>
                                                        <td className="px-3 py-3 text-sm text-grey-2">{item.quantity}</td>
                                                        <td className="px-3 py-3 text-sm text-grey-2">{item.unit_name}</td>
                                                        <td className="px-3 py-3 text-sm text-grey-2">{formatPrice(item.price_per_unit)}</td>
                                                        <td className="px-3 py-3 text-sm text-grey-2">{formatPrice(item.quantity * item.price_per_unit)}</td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={6} className="px-3 py-8 text-center text-sm text-grey-desc">
                                                        No items found
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Grand Total */}
                            <div className="flex justify-end">
                                <div className="flex items-center gap-4 bg-white-2 px-6 py-3 rounded-lg">
                                    <span className="text-sm font-medium text-grey-desc">Grand Total</span>
                                    <span className="text-lg font-semibold text-primary-orange">
                                        Rp {formatPrice(poDetail.total_value)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ) : null}
                </div>

                {/* Footer */}
                <div className="flex justify-end px-6 py-4 border-t border-white-3">
                    <CustomButton
                        variant="outline"
                        size="md"
                        onClick={onClose}
                    >
                        Close
                    </CustomButton>
                </div>
            </div>
        </div>
    );
}
