'use client';

import React, { useState, useEffect } from "react";
import { useParams } from 'next/navigation';
import Link from 'next/link';

import { CustomInput } from "@/components/ui/input";
import Dropdown from "@/components/ui/dropdown";
import EmptyStateTable from "@/components/EmptyStateTable";
import DeleteConfirmationModal from "@/components/modal-DeleteConfirmation";
import ViewDetailPOModal from "@/components/modal-viewDetailPO";
import ApprovePOModal from "@/components/modal-approvePO";
import ConfirmationStockModal from "@/components/modal-confirmationStock";

import {
    Plus,
    Search,
    Trash,
    Eye,
    Pencil
} from 'lucide-react';
import { CustomButton } from "@/components/ui/customButton";
import { useUser } from '@/context/Usercontext';
import { createClient } from '@/utils/supabase/client';

export default function PurchaseOrderPage() {
    const { user, selectedOutletId } = useUser();
    const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
    const [outletOptions, setOutletOptions] = useState<{ label: string; value: string }[]>([
        { label: 'All outlet', value: 'All outlet' },
    ]);
    const [loading, setLoading] = useState(true);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isViewDetailOpen, setIsViewDetailOpen] = useState(false);
    const [isApproveOpen, setIsApproveOpen] = useState(false);
    const [isConfirmStockOpen, setIsConfirmStockOpen] = useState(false);
    const [selectedPOId, setSelectedPOId] = useState<string | null>(null);
    const [selectedApproveId, setSelectedApproveId] = useState<string | null>(null);
    const [selectedConfirmId, setSelectedConfirmId] = useState<string | null>(null);
    const params = useParams();
    const outletId = Array.isArray(params.id) ? params.id[0] : params.id;

    // State untuk pencarian dan filter
    const [searchQuery, setSearchQuery] = useState('');
    const [outletFilter, setOutletFilter] = useState('All outlet');
    const [statusFilter, setStatusFilter] = useState('All status');
    const [confirmationFilter, setConfirmationFilter] = useState('All confirmation');
    
    // State untuk teks "All outlet" / "Showing result"
    const [hasActiveFilter, setHasActiveFilter] = useState(false);

    const statusOptions = [
        { label: 'All status', value: 'All status' },
        { label: 'Fully Approved', value: 'Fully Approved' },
        { label: 'Waiting Approval 1', value: 'Waiting Approval 1' },
        { label: 'Waiting Approval 2', value: 'Waiting Approval 2' },
        { label: 'Rejected Approval 1', value: 'Rejected Approval 1' },
        { label: 'Rejected Approval 2', value: 'Rejected Approval 2' },
    ];

    const confirmationOptions = [
        { label: 'All confirmation', value: 'All confirmation' },
        { label: 'Confirmed', value: 'Confirmed' },
        { label: 'Pending', value: 'Pending' },
    ];

    const updateFilterState = () => {
        const hasFilter =
            searchQuery.length > 0 || outletFilter !== 'All outlet' || statusFilter !== 'All status' || confirmationFilter !== 'All confirmation';
        setHasActiveFilter(hasFilter);
    };

    const sortPurchaseOrders = (orders: any[]) => {
        const priorityStatus = user?.role === 'Kepala Purchasing'
            ? 'Waiting Approval 1'
            : user?.role === 'Kepala Gudang'
                ? 'Waiting Approval 2'
                : null;

        return [...orders].sort((a, b) => {
            const aPriority = priorityStatus && a.po_status === priorityStatus ? 0 : 1;
            const bPriority = priorityStatus && b.po_status === priorityStatus ? 0 : 1;

            if (aPriority !== bPriority) {
                return aPriority - bPriority;
            }

            const aDate = a.order_date ? new Date(a.order_date).getTime() : 0;
            const bDate = b.order_date ? new Date(b.order_date).getTime() : 0;
            return bDate - aDate;
        });
    };

    const getStatusBadgeClass = (status?: string | null) => {
        const normalizedStatus = status?.trim() || '';
        switch (normalizedStatus) {
            case 'Waiting Approval 1':
                return 'bg-bg-state-yellow text-state-yellow';
            case 'Waiting Approval 2':
                return 'bg-bg-state-blue text-state-blue';
            case 'Fully Approved':
                return 'bg-bg-state-green text-state-green';
            case 'Rejected Approval 1':
            case 'Rejected Approval 2':
                return 'bg-bg-state-red text-state-red';
            default:
                return 'bg-white-3 text-grey-desc';
        }
    };

    const fetchOutlets = async () => {
        try {
            const response = await fetch('/api/outlet/get-outlet');
            const result = await response.json();

            if (response.ok && Array.isArray(result.data)) {
                const mapped = result.data.map((outlet: any) => ({
                    label: outlet.outlet_name,
                    value: outlet.id_outlet,
                }));
                setOutletOptions([{ label: 'All outlet', value: 'All outlet' }, ...mapped]);
            } else {
                setOutletOptions([{ label: 'All outlet', value: 'All outlet' }]);
            }
        } catch (error) {
            console.error('Connection error while fetching outlets:', error);
            setOutletOptions([{ label: 'All outlet', value: 'All outlet' }]);
        }
    };

    const fetchPurchaseOrders = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();

            if (searchQuery) {
                params.set('search', searchQuery);
            }

            // Apply outlet filtering: Owner sees all, others see only their outlet
            const effectiveOutletId = user?.role === 'Owner' ? null : user?.outletId ?? selectedOutletId;
            
            if (effectiveOutletId) {
                params.set('outletId', String(effectiveOutletId));
            } else if (outletFilter && outletFilter !== 'All outlet') {
                params.set('outletId', outletFilter);
            }

            // Filter by status
            if (user?.role === 'Staf Gudang') {
                params.set('status', 'Fully Approved');
            } else if (statusFilter && statusFilter !== 'All status') {
                params.set('status', statusFilter);
            }

            // Filter by confirmation status
            if (confirmationFilter && confirmationFilter !== 'All confirmation') {
                params.set('confirmationStatus', confirmationFilter);
            }

            const response = await fetch(`/api/order/get-po?${params.toString()}`);
            const result = await response.json();

            if (response.ok && Array.isArray(result.data)) {
                setPurchaseOrders(sortPurchaseOrders(result.data));
            } else {
                setPurchaseOrders([]);
            }
        } catch (error) {
            console.error('Connection error while fetching purchase orders:', error);
            setPurchaseOrders([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        updateFilterState();
        fetchPurchaseOrders();
    }, [outletId, searchQuery, outletFilter, statusFilter, confirmationFilter, user]);

    useEffect(() => {
        fetchOutlets();
    }, []);

    const handleOpenViewDetail = (id: string) => {
        setSelectedPOId(id);
        setIsViewDetailOpen(true);
    };

    const handleCloseViewDetail = () => {
        setIsViewDetailOpen(false);
        setSelectedPOId(null);
    };

    const handleOpenApprove = (id: string) => {
        setSelectedApproveId(id);
        setIsApproveOpen(true);
    };

    const handleCloseApprove = () => {
        setIsApproveOpen(false);
        setSelectedApproveId(null);
    };

    const handleOpenConfirmStock = (id: string) => {
        setSelectedConfirmId(id);
        setIsConfirmStockOpen(true);
    };

    const handleCloseConfirmStock = () => {
        setIsConfirmStockOpen(false);
        setSelectedConfirmId(null);
    };

    const handleOpenDelete = (id: string) => {
        setSelectedPOId(id);
        setIsDeleteOpen(true);
    };

    const handleCloseDelete = () => {
        setIsDeleteOpen(false);
        setSelectedPOId(null);
    };

    const handleConfirmDelete = async () => {
        if (!selectedPOId) {
            alert('Purchase order id is missing.');
            return;
        }

        try {
            const response = await fetch('/api/order/delete-po', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id: selectedPOId }),
            });

            const result = await response.json();

            if (response.ok) {
                alert(result.message || 'Purchase order deleted successfully.');
                fetchPurchaseOrders();
            } else {
                alert(result.message || 'Failed to delete purchase order.');
            }
        } catch (error) {
            console.error('Failed to delete purchase order:', error);
            alert('Connection error, please try again later.');
        } finally {
            handleCloseDelete();
        }
    };

    const handleApprove = async (id: string) => {
        if (!user?.role) {
            alert('User role is missing.');
            return;
        }

        try {
            const response = await fetch('/api/order/approve-po', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id,
                    action: 'approve',
                    role: user.role,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || 'Failed to approve purchase order.');
                return;
            }

            alert(result.message || 'Purchase order approved successfully.');
            fetchPurchaseOrders();
            handleCloseApprove();
        } catch (error) {
            console.error('Failed to approve purchase order:', error);
            alert('Connection error, please try again later.');
        }
    };

    const handleReject = async (id: string) => {
        if (!user?.role) {
            alert('User role is missing.');
            return;
        }

        try {
            const response = await fetch('/api/order/approve-po', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id,
                    action: 'reject',
                    role: user.role,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || 'Failed to reject purchase order.');
                return;
            }

            alert(result.message || 'Purchase order rejected successfully.');
            fetchPurchaseOrders();
            handleCloseApprove();
        } catch (error) {
            console.error('Failed to reject purchase order:', error);
            alert('Connection error, please try again later.');
        }
    };

    const handleConfirmStock = async (payload: { id: string; receivedDate: Date; files: File[] }) => {
        try {
            const supabase = createClient();
            let imgEvidenceUrl: string | null = null;

            if (payload.files && payload.files.length > 0) {
                const file = payload.files[0];
                const filePath = `po-proof/${payload.id}/${Date.now()}-${file.name}`;

                const { error: uploadError } = await supabase
                    .storage
                    .from('po-proof')
                    .upload(filePath, file, { upsert: true });

                if (uploadError) {
                    alert(uploadError.message || 'Failed to upload proof image.');
                    return;
                }

                const { data } = supabase
                    .storage
                    .from('po-proof')
                    .getPublicUrl(filePath);

                imgEvidenceUrl = data?.publicUrl || null;
            }

            const response = await fetch('/api/order/confirm-stock', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id: payload.id,
                    receivedDate: payload.receivedDate.toISOString(),
                    imgEvidenceUrl,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || 'Failed to confirm stock in.');
                return;
            }

            alert(result.message || 'Stock confirmed successfully.');
            fetchPurchaseOrders();
            handleCloseConfirmStock();
        } catch (error) {
            console.error('Failed to confirm stock in:', error);
            alert('Connection error, please try again later.');
        }
    };

    const handleRequestReturn = async (payload: {
        id: string;
        returnDate: Date;
        files: File[];
        reason: string;
        items: any[];
    }) => {
        try {
            const supabase = createClient();
            let imgEvidenceUrl: string | null = null;

            if (payload.files && payload.files.length > 0) {
                const file = payload.files[0];
                const filePath = `po-return/${payload.id}/${Date.now()}-${file.name}`;

                const { error: uploadError } = await supabase
                    .storage
                    .from('po-proof')
                    .upload(filePath, file, { upsert: true });

                if (uploadError) {
                    alert(uploadError.message || 'Failed to upload proof image.');
                    return;
                }

                const { data } = supabase
                    .storage
                    .from('po-proof')
                    .getPublicUrl(filePath);

                imgEvidenceUrl = data?.publicUrl || null;
            }

            const response = await fetch('/api/order/request-return', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id_purchase_order: payload.id,
                    returnDate: payload.returnDate.toISOString(),
                    reason: payload.reason,
                    imgEvidenceUrl,
                    items: payload.items,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || 'Failed to submit return request.');
                return;
            }

            alert(result.message || 'Return request submitted successfully.');
            fetchPurchaseOrders();
            handleCloseConfirmStock();
        } catch (error) {
            console.error('Failed to submit return request:', error);
            alert('Connection error, please try again later.');
        }
    };

    return (
        <div className='w-full'>
            <div className="w-full max-w-none px-8 py-6 bg-white-1 rounded-2xl flex flex-col justify-between items-start shadow-sm">
                <div className="w-full flex flex-col gap-6 items-start">
                    <div className="flex justify-between items-center w-full">
                        <div className="flex justify-between items-center w-full">
                        <div className="justify-start flex flex-col gap-1">
                            <h1 className="font-semibold text-lg text-primary-blue">
                                {user?.role === 'Staf Gudang' ? 'Stock In' : 'Purchase Order'}
                            </h1>
                            <p className="text-sm font-medium text-grey-desc">
                                {hasActiveFilter
                                    ? 'Showing result'
                                    : user?.role === 'Staf Gudang'
                                        ? 'All stock in'
                                        : 'All purchase orders'}
                            </p>
                        </div>
                        {user?.role === 'Staf Purchasing' && (
                            <Link href="/form/order/issue-purchase-order">
                                <CustomButton
                                    variant="primary"
                                    size="lg"
                                    iconPlacement="right"
                                    Icon={Plus}
                                >
                                    Issue Purchase Order
                                </CustomButton>
                            </Link>
                        )}
                        </div>
                    </div>
                    {/* Line */}
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>
                    <div className="self-stretch w-full flex justify-between items-center">
                        <CustomInput
                            placeholder="Search by order number"
                            className="w-64 gap-3"
                            iconLeft={<Search />}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />

                        <div className="flex gap-3">
                            {user?.role !== 'Staf Gudang' && (
                                <Dropdown
                                    className="w-64"
                                    placeholder="All Status"
                                    options={statusOptions}
                                    value={statusFilter}
                                    onChange={setStatusFilter}
                                />
                            )}
                            <Dropdown
                                className="w-64"
                                placeholder="All Confirmation"
                                options={confirmationOptions}
                                value={confirmationFilter}
                                onChange={setConfirmationFilter}
                            />
                            {user?.role === 'Owner' && (
                                <Dropdown
                                    className="w-64"
                                    placeholder="All Outlet"
                                    options={outletOptions}
                                    value={outletFilter}
                                    onChange={setOutletFilter}
                                />
                            )}
                        </div>
                    </div>
                    <div className="w-full flex flex-col gap-0.5">
                        {/* Header Tabel */}
                        <div className="bg-white-2 px-3 py-4 self-stretch w-full outline-1 outline-white-3 grid grid-cols-[2.5rem_1fr_1.25fr_1fr_1fr_1fr_9rem] items-center gap-6 text-grey-desc">
                            <div className="text-sm font-semibold uppercase">No.</div>
                            <div className="text-sm font-semibold uppercase">Order No.</div>
                            <div className="text-sm font-semibold uppercase">Date Issue</div>
                            <div className="text-sm font-semibold uppercase">Total Price (Rp)</div>
                            <div className="text-sm font-semibold uppercase">Status</div>
                            <div className="text-sm font-semibold uppercase">Confirmation Status</div>
                            <div className="text-sm font-semibold uppercase"></div>
                        </div>

                        {/* Konten Tabel */}
                        {loading ? (
                            <div className="w-full text-center py-8 text-grey-desc">Loading data...</div>
                        ) : purchaseOrders.length > 0 ? (
                            purchaseOrders.map((po, index) => {
                                const formatDate = (dateString: string) => {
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

                                return (
                                    <div key={po.id_purchase_order} className="px-3 py-4 self-stretch w-full border-b border-white-3 grid grid-cols-[2.5rem_1fr_1.25fr_1fr_1fr_1fr_9rem] items-center gap-6 text-grey-2">
                                        <div className="text-sm font-medium">{index + 1}.</div>
                                        <div className="text-sm font-medium">{po.order_number ?? '-'}</div>
                                        <div className="text-sm font-medium">{formatDate(po.order_date)}</div>
                                        <div className="text-sm font-medium">{formatPrice(po.total_value)}</div>
                                        <div className="text-sm font-medium">
                                            <div className="flex items-center">
                                                <div
                                                    className={`px-1.5 py-0.5 rounded-md text-sm font-medium ${getStatusBadgeClass(po.po_status)}`}
                                                >
                                                    {po.po_status ?? '-'}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-sm font-medium">{po.confirmation_status ?? '-'}</div>
                                        <div className="flex justify-end gap-2">
                                            <CustomButton
                                                variant="ghost"
                                                size="smallIcon"
                                                Icon={Eye}
                                                onClick={() => handleOpenViewDetail(po.id_purchase_order)}
                                            />
                                            {user?.role === 'Staf Gudang' && po.confirmation_status === 'Pending' && (
                                                <CustomButton
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => handleOpenConfirmStock(po.id_purchase_order)}
                                                >
                                                    Confirm
                                                </CustomButton>
                                            )}
                                            {user?.role === 'Kepala Purchasing' && po.po_status === 'Waiting Approval 1' && (
                                                <CustomButton
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => handleOpenApprove(po.id_purchase_order)}
                                                >
                                                    Approval
                                                </CustomButton>
                                            )}
                                            {user?.role === 'Kepala Gudang' && po.po_status === 'Waiting Approval 2' && (
                                                <CustomButton
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => handleOpenApprove(po.id_purchase_order)}
                                                >
                                                    Approval
                                                </CustomButton>
                                            )}
                                            {user?.role === 'Staf Purchasing' && po.po_status === 'Waiting Approval 1' && (
                                                <>
                                                    <Link href={`/form/order/edit-purchase-order/${po.id_purchase_order}`}>
                                                        <CustomButton
                                                            variant="ghost"
                                                            size="smallIcon"
                                                            Icon={Pencil}
                                                        />
                                                    </Link>
                                                    <CustomButton
                                                        variant="Red"
                                                        size="smallIcon"
                                                        Icon={Trash}
                                                        onClick={() => handleOpenDelete(po.id_purchase_order)}
                                                    />
                                                </>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <EmptyStateTable
                                title="Purchase order not found"
                                orangeDesc="Issue purchase order"
                                description=" to create a new purchase order."
                            />
                        )}
                    </div>
                </div>
            </div>
            <ViewDetailPOModal
                isOpen={isViewDetailOpen}
                onClose={handleCloseViewDetail}
                poId={selectedPOId}
            />
            <ApprovePOModal
                isOpen={isApproveOpen}
                onClose={handleCloseApprove}
                poId={selectedApproveId}
                onApprove={handleApprove}
                onReject={handleReject}
                title={user?.role === 'Kepala Gudang' ? 'Approval Kepala Gudang' : 'Approval Kepala Purchasing'}
                approveLabel="Approve"
                rejectLabel="Reject"
            />
            <ConfirmationStockModal
                isOpen={isConfirmStockOpen}
                onClose={handleCloseConfirmStock}
                poId={selectedConfirmId}
                onConfirm={handleConfirmStock}
                onRequestReturn={handleRequestReturn}
            />
            <DeleteConfirmationModal
                isOpen={isDeleteOpen}
                onCancel={handleCloseDelete}
                onConfirm={handleConfirmDelete}
            />
        </div>
    );
}