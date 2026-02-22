'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CustomButton } from './ui/customButton';

interface ReturnItem {
    id_return_item: string;
    stock_name: string;
    quantity: number;
    unit_name: string;
    amount: number;
}

interface ReturnDetail {
    id_return: string;
    order_number: string;
    return_status: string;
    return_date: string;
    total_value: number;
    reason: string;
    img_evidence_url?: string;
    items: ReturnItem[];
}

interface ApproveReturnModalProps {
    isOpen: boolean;
    onClose: () => void;
    returnId: string | null;
    onApprove: (returnId: string) => void;
    onReject: (returnId: string) => void;
    title?: string;
    approveLabel?: string;
    rejectLabel?: string;
}

export default function ApproveReturnModal({
    isOpen,
    onClose,
    returnId,
    onApprove,
    onReject,
    title = 'Approve Return Request',
    approveLabel = 'Approve',
    rejectLabel = 'Reject',
}: ApproveReturnModalProps) {
    const [loading, setLoading] = useState(false);
    const [returnDetail, setReturnDetail] = useState<ReturnDetail | null>(null);

    useEffect(() => {
        const fetchReturnDetail = async () => {
            if (!returnId || !isOpen) return;
            try {
                setLoading(true);
                const response = await fetch(`/api/return/get-return?id=${returnId}`);
                const result = await response.json();
                if (response.ok && result.data) {
                    setReturnDetail(result.data);
                } else {
                    alert(result.message || 'Failed to fetch return details.');
                    onClose();
                }
            } catch (error) {
                console.error('Error fetching return details:', error);
                alert('An error occurred while fetching return details.');
                onClose();
            } finally {
                setLoading(false);
            }
        };
        fetchReturnDetail();
    }, [returnId, isOpen, onClose]);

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

    // Ensure items is always an array for rendering
    const items = (returnDetail && Array.isArray(returnDetail.items)) ? returnDetail.items : [];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="bg-white-1 rounded-2xl shadow-lg w-full max-w-3xl max-h-[90vh] flex flex-col">
                {/* Header */}
                <div className="flex justify-between items-center px-6 py-4 border-b border-white-3">
                    <h2 className="text-lg font-semibold text-primary-blue">{title}</h2>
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
                        <div className="text-center py-8 text-grey-desc">Loading return details...</div>
                    ) : returnDetail ? (
                        <div className="flex flex-col gap-6">
                            {/* Return Information */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-grey-desc">PO Number</label>
                                    <p className="text-sm font-semibold text-grey-2">{returnDetail.order_number}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-grey-desc">Return Date</label>
                                    <p className="text-sm font-semibold text-grey-2">{formatDate(returnDetail.return_date)}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-grey-desc">Status</label>
                                    <p className="text-sm font-semibold text-grey-2">{returnDetail.return_status || '-'}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-grey-desc">Reason</label>
                                    <p className="text-sm font-semibold text-grey-2">{returnDetail.reason || '-'}</p>
                                </div>
                            </div>

                            <div className="h-px bg-white-3"></div>

                            {/* Item List */}
                            <div className="flex flex-col gap-3">
                                <h3 className="text-sm font-semibold text-primary-orange uppercase">Returned Items</h3>
                                <div className="max-h-64 overflow-y-auto border border-white-3 rounded-lg">
                                    <table className="w-full">
                                        <thead className="bg-white-2 sticky top-0">
                                            <tr>
                                                <th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">No.</th>
                                                <th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Stock Name</th>
                                                <th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Quantity</th>
                                                <th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Unit</th>
                                                <th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Amount (Rp)</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {items.length > 0 ? (
                                                items.map((item, index) => (
                                                    <tr key={item.id_return_item} className="border-t border-white-3">
                                                        <td className="px-3 py-3 text-sm text-grey-2">{index + 1}.</td>
                                                        <td className="px-3 py-3 text-sm text-grey-2">{item.stock_name}</td>
                                                        <td className="px-3 py-3 text-sm text-grey-2">{item.quantity}</td>
                                                        <td className="px-3 py-3 text-sm text-grey-2">{item.unit_name}</td>
                                                        <td className="px-3 py-3 text-sm text-grey-2">{formatPrice(item.amount)}</td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={5} className="px-3 py-8 text-center text-sm text-grey-desc">
                                                        No items found
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Grand Total & Proof */}
                            <div className="flex flex-col md:flex-row justify-between gap-4 items-center">
                                <div className="flex items-center gap-4 bg-white-2 px-6 py-3 rounded-lg">
                                    <span className="text-sm font-medium text-grey-desc">Total Value</span>
                                    <span className="text-lg font-semibold text-primary-orange">
                                        Rp {formatPrice(returnDetail.total_value)}
                                    </span>
                                </div>
                                {returnDetail.img_evidence_url && (
                                    <div className="flex flex-col items-center">
                                        <span className="text-sm font-medium text-grey-desc mb-1">Proof Image</span>
                                        <img
                                            src={returnDetail.img_evidence_url}
                                            alt="Proof"
                                            className="max-h-32 max-w-xs rounded border border-white-3 object-contain"
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : null}
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 px-6 py-4 border-t border-white-3">
                    <CustomButton
                        variant="secondary"
                        size="md"
                        onClick={() => returnId && onReject(returnId)}
                    >
                        {rejectLabel}
                    </CustomButton>
                    <CustomButton
                        variant="primary"
                        size="lg"
                        onClick={() => returnId && onApprove(returnId)}
                    >
                        {approveLabel}
                    </CustomButton>
                </div>
            </div>
        </div>
    );
}
