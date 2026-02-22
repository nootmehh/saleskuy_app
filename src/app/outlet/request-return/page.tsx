'use client';

import React, { useState, useEffect } from "react";
import { useParams } from 'next/navigation';
import Link from 'next/link';

import { CustomInput } from "@/components/ui/input";
import Dropdown from "@/components/ui/dropdown";
import EmptyStateTable from "@/components/EmptyStateTable";
import ViewRequestReturnModal from '@/components/modal-viewRequestReturn';
import ApproveReturnModal from '@/components/modal-approveReturn';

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

export default function RequestReturnPage() {
    useEffect(() => {
        const fetchReturnRequests = async () => {
            setLoading(true);
            try {
                const response = await fetch('/api/return/get-return');
                const result = await response.json();
                if (response.ok && result.data) {
                    setReturnRequests(result.data);
                } else {
                    setReturnRequests([]);
                }
            } catch (error) {
                setReturnRequests([]);
            } finally {
                setLoading(false);
            }
        };
        fetchReturnRequests();
    }, []);
    const { user, selectedOutletId } = useUser();
    const [returnRequests, setReturnRequests] = useState<any[]>([]);
    const [outletOptions, setOutletOptions] = useState<{ label: string; value: string }[]>([
        { label: 'All outlet', value: 'All outlet' },
    ]);
    const [loading, setLoading] = useState(true);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isViewRequestReturnOpen, setIsViewRequestReturnOpen] = useState(false);
    const [selectedReturnId, setSelectedReturnId] = useState<string | null>(null);
    const [isApproveOpen, setIsApproveOpen] = useState(false);
    const [selectedApproveReturnId, setSelectedApproveReturnId] = useState<string | null>(null);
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

    // Filtered data
    const filteredReturnRequests = returnRequests.filter((ret) => {
        // Search by order number
        const matchesSearch = searchQuery.trim() === '' || (ret.order_number ?? '').toLowerCase().includes(searchQuery.toLowerCase());
        // Filter by outlet (if available in data)
        const matchesOutlet = outletFilter === 'All outlet' || (ret.outlet_name === outletFilter || ret.outlet_id === outletFilter);
        // Filter by status
        const matchesStatus = statusFilter === 'All status' || (ret.return_status === statusFilter);
        // (Confirmation filter not implemented, as not present in UI/data)
        return matchesSearch && matchesOutlet && matchesStatus;
    });

    const statusOptions = [
        { label: 'All status', value: 'All status' },
        { label: 'Approved', value: 'Approved' },
        { label: 'Waiting Approval', value: 'Waiting Approval' },
        { label: 'Rejected', value: 'Rejected' },
    ];

    useEffect(() => {
        const hasFilter =
            searchQuery.length > 0 || outletFilter !== 'All outlet' || statusFilter !== 'All status' || confirmationFilter !== 'All confirmation';
        setHasActiveFilter(hasFilter);
    }, [searchQuery, outletFilter, statusFilter, confirmationFilter]);

    // ...existing code (all logic, hooks, handlers)...
    return (
        <div className='w-full'>
            <div className="w-full max-w-none px-8 py-6 bg-white-1 rounded-2xl flex flex-col justify-between items-start shadow-sm">
                <div className="w-full flex flex-col gap-6 items-start">
                    <div className="flex justify-between items-center w-full">
                        <div className="flex justify-between items-center w-full">
                        <div className="justify-start flex flex-col gap-1">
                            <h1 className="font-semibold text-lg text-primary-blue">
                                Request Return
                            </h1>
                            <p className="text-sm font-medium text-grey-desc">
                                {hasActiveFilter
                                    ? 'Showing result'
                                    : 'All Return Requests'}
                            </p>
                        </div>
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
                                <Dropdown
                                    className="w-64"
                                    placeholder="All Status"
                                    options={statusOptions}
                                    value={statusFilter}
                                    onChange={setStatusFilter}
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
                        <div className="bg-white-2 px-3 py-4 self-stretch w-full outline-1 outline-white-3 grid grid-cols-[2.5rem_1fr_1.25fr_1fr_1fr_6rem_6rem] items-center gap-6 text-grey-desc">
                            <div className="text-sm font-semibold uppercase">No.</div>
                            <div className="text-sm font-semibold uppercase">Order No.</div>
                            <div className="text-sm font-semibold uppercase">Date</div>
                            <div className="text-sm font-semibold uppercase">Total Value</div>
                            <div className="text-sm font-semibold uppercase">Status</div>
                            <div className="text-sm font-semibold uppercase"> </div>
                            <div className="text-sm font-semibold uppercase"> </div>
                        </div>

                        {/* Konten Tabel */}
                        {loading ? (
                            <div className="w-full text-center py-8 text-grey-desc">Loading data...</div>
                        ) : filteredReturnRequests.length > 0 ? (
                            filteredReturnRequests.map((ret, index) => {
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
                                    <div key={ret.id_return} className="px-3 py-4 self-stretch w-full border-b border-white-3 grid grid-cols-[2.5rem_1fr_1.25fr_1fr_1fr_6rem_6rem] items-center gap-6 text-grey-2">
                                        <div className="text-sm font-medium">{index + 1}.</div>
                                        <div className="text-sm font-medium">{ret.order_number ?? '-'}</div>
                                        <div className="text-sm font-medium">{formatDate(ret.return_date)}</div>
                                        <div className="text-sm font-medium">{formatPrice(ret.total_value)}</div>
                                        <div className="text-sm font-medium">{ret.return_status ?? '-'}</div>
                                        <div className="flex justify-end">
                                            <CustomButton
                                                variant="ghost"
                                                size="smallIcon"
                                                Icon={Eye}
                                                onClick={() => {
                                                    setSelectedReturnId(ret.id_return);
                                                    setIsViewRequestReturnOpen(true);
                                                }}
                                            />
                                        </div>
                                        {user?.role === 'Kepala Purchasing' && ret.return_status === 'Waiting Approval' ? (
                                            <div className="flex justify-end">
                                                <CustomButton
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => {
                                                        setSelectedApproveReturnId(ret.id_return);
                                                        setIsApproveOpen(true);
                                                    }}
                                                >
                                                    Approval
                                                </CustomButton>
                                            </div>
                                        ) : null}
                                    </div>
                                );
                            })
                        ) : (
                            <EmptyStateTable
                                title="Return request not found"
                                orangeDesc="Request return"
                                description=" to create a new return request."
                            />
                        )}
                    </div>
                </div>
            </div>
            {/* View Request Return Modal */}
            <ViewRequestReturnModal
                isOpen={isViewRequestReturnOpen}
                onClose={() => {
                    setIsViewRequestReturnOpen(false);
                    setSelectedReturnId(null);
                }}
                returnId={selectedReturnId}
            />

            {/* Approve Return Modal */}
            <ApproveReturnModal
                isOpen={isApproveOpen}
                onClose={() => {
                    setIsApproveOpen(false);
                    setSelectedApproveReturnId(null);
                }}
                returnId={selectedApproveReturnId}
                onApprove={async (returnId) => {
                    // Call approve API
                    await fetch('/api/return/approve', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ returnId, action: 'approve' }),
                    });
                    setIsApproveOpen(false);
                    setSelectedApproveReturnId(null);
                    // Refresh data
                    const response = await fetch('/api/return/get-return');
                    const result = await response.json();
                    setReturnRequests(result.data || []);
                }}
                onReject={async (returnId) => {
                    // Call reject API
                    await fetch('/api/return/approve', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ returnId, action: 'reject' }),
                    });
                    setIsApproveOpen(false);
                    setSelectedApproveReturnId(null);
                    // Refresh data
                    const response = await fetch('/api/return/get-return');
                    const result = await response.json();
                    setReturnRequests(result.data || []);
                }}
            />
        </div>
    );
}