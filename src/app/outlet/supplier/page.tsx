'use client';

import React, { useState, useEffect } from "react";
import Link from 'next/link';

import { CustomInput } from "@/components/ui/input";
import EmptyStateTable from "@/components/EmptyStateTable";
import DeleteConfirmationModal from "@/components/modal-DeleteConfirmation";

import {
    Plus,
    Pencil,
    Search,
    Trash
} from 'lucide-react';
import { CustomButton } from "@/components/ui/customButton";
import { useUser } from "@/context/Usercontext";

export default function SupplierPage() {
    const [suppliers, setSuppliers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
    const { user, selectedOutletId } = useUser();

    // State untuk pencarian dan filter
    const [searchQuery, setSearchQuery] = useState('');
    
    // State untuk teks "All outlet" / "Showing result"
    const [hasActiveFilter, setHasActiveFilter] = useState(false);

    const updateFilterState = () => {
        const hasFilter = searchQuery.trim().length > 0;
        setHasActiveFilter(hasFilter);
    };

    const fetchSuppliers = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            const effectiveOutletId = user?.outletId ?? selectedOutletId;
            const trimmedSearch = searchQuery.trim();

            if (trimmedSearch) {
                params.set('search', trimmedSearch);
            }

            if (effectiveOutletId !== null && effectiveOutletId !== undefined) {
                params.set('outletId', String(effectiveOutletId));
            }

            const response = await fetch(`/api/supplier/get-supplier?${params.toString()}`);
            const result = await response.json();

            if (response.ok && Array.isArray(result.data)) {
                setSuppliers(result.data);
            } else {
                setSuppliers([]);
            }
        } catch (error) {
            console.error('Connection error while fetching suppliers:', error);
            setSuppliers([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        updateFilterState();
        fetchSuppliers();
    }, [user?.outletId, selectedOutletId, searchQuery]);

    const handleOpenDelete = (id: string) => {
        setSelectedSupplierId(id);
        setIsDeleteOpen(true);
    };

    const handleCloseDelete = () => {
        setIsDeleteOpen(false);
        setSelectedSupplierId(null);
    };

    const handleConfirmDelete = async () => {
        if (!selectedSupplierId) {
            alert('Supplier id is missing.');
            return;
        }

        try {
            const response = await fetch('/api/supplier/delete-supplier', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id: selectedSupplierId }),
            });

            const result = await response.json();

            if (response.ok) {
                alert(result.message || 'Supplier deleted successfully.');
                fetchSuppliers();
            } else {
                alert(result.message || 'Failed to delete supplier.');
            }
        } catch (error) {
            console.error('Failed to delete supplier:', error);
            alert('Connection error, please try again later.');
        } finally {
            handleCloseDelete();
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
                                Supplier list
                            </h1>
                            <p className="text-sm font-medium text-grey-desc">
                                {hasActiveFilter ? 'Showing result' : 'All supplier'}
                            </p>
                        </div>
                        <Link href="/form/supplier/add-supplier">
                            <CustomButton
                                variant="primary"
                                size="lg"
                                iconPlacement="right"
                                Icon={Plus}
                            >
                                Add supplier
                            </CustomButton>
                        </Link>
                        </div>
                    </div>
                    {/* Line */}
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>
                    <div className="self-stretch w-full flex justify-between items-center">
                        <CustomInput
                            placeholder="Search by name"
                            className="w-64 gap-3"
                            iconLeft={<Search />}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        
                    </div>
                    <div className="w-full flex flex-col gap-[2px]">
                        {/* Header Tabel */}
                        <div className="bg-white-2 px-3 py-4 self-stretch w-full outline-1 outline-white-3 grid grid-cols-[2.5rem_1.5fr_1fr_1.5fr_1fr_5.5rem] items-center gap-6 text-grey-desc">
                            <div className="text-sm font-semibold uppercase">No.</div>
                            <div className="text-sm font-semibold uppercase">Name</div>
                            <div className="text-sm font-semibold uppercase">Code</div>
                            <div className="text-sm font-semibold uppercase">Email</div>
                            <div className="text-sm font-semibold uppercase">Outlet</div>
                            <div className="text-sm font-semibold uppercase"></div>
                        </div>

                        {/* Konten Tabel */}
                        {loading ? (
                            <div className="w-full text-center py-8 text-grey-desc">Loading data...</div>
                        ) : suppliers.length > 0 ? (
                            suppliers.map((supplierItem, index) => (
                                <div key={supplierItem.id_supplier} className="px-3 py-4 self-stretch w-full border-b border-white-3 grid grid-cols-[2.5rem_1.5fr_1fr_1.5fr_1fr_5.5rem] items-center gap-6 text-grey-2">
                                    <div className="text-sm font-medium">{index + 1}.</div>
                                    <div className="text-sm font-medium">{supplierItem.supplier_name ?? '-'}</div>
                                    <div className="text-sm font-medium">{supplierItem.supplier_code ?? '-'}</div>
                                    <div className="text-sm font-medium">{supplierItem.supplier_email ?? '-'}</div>
                                    <div className="text-sm font-medium">{supplierItem.outlet_name ?? '-'}</div>
                                    <div className="flex justify-end gap-2">
                                        <Link href={`/form/supplier/edit-supplier/${supplierItem.id_supplier}`}>
                                            <CustomButton variant="ghost" size="smallIcon" Icon={Pencil} />
                                        </Link>
                                        <CustomButton
                                            variant="Red"
                                            size="smallIcon"
                                            Icon={Trash}
                                            onClick={() => handleOpenDelete(supplierItem.id_supplier)}
                                        />
                                    </div>
                                </div>
                            ))
                        ) : (
                            <EmptyStateTable
                                title="Supplier not found"
                                orangeDesc="Add supplier"
                                description=" to create a new supplier."
                            />
                        )}
                    </div>
                </div>
            </div>
            <DeleteConfirmationModal
                isOpen={isDeleteOpen}
                onCancel={handleCloseDelete}
                onConfirm={handleConfirmDelete}
            />
        </div>
    );
}