'use client';

import React, { useEffect, useState } from "react";
import Link from 'next/link';

import { CustomInput } from "@/components/ui/input";
import Dropdown from "@/components/ui/dropdown";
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

export default function StockListPage() {
    const { user, selectedOutletId } = useUser();
    const [stocks, setStocks] = useState<any[]>([]);
    const [supplierOptions, setSupplierOptions] = useState<{ label: string; value: string }[]>([
        { label: 'All supplier', value: 'All supplier' },
    ]);
    const [loading, setLoading] = useState(true);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [selectedStockId, setSelectedStockId] = useState<string | null>(null);

    // State untuk pencarian dan filter
    const [searchQuery, setSearchQuery] = useState('');
    const [supplierFilter, setSupplierFilter] = useState('All supplier');

    // State untuk teks "All stock" / "Showing result"
    const [hasActiveFilter, setHasActiveFilter] = useState(false);

    const updateFilterState = () => {
        const hasFilter =
            searchQuery.length > 0 || supplierFilter !== 'All supplier';
        setHasActiveFilter(hasFilter);
    };

    const fetchSuppliers = async () => {
        try {
            const params = new URLSearchParams();
            const effectiveOutletId = user?.role === 'Owner'
                ? null
                : user?.outletId ?? selectedOutletId;

            if (effectiveOutletId !== null && effectiveOutletId !== undefined) {
                params.set('outletId', String(effectiveOutletId));
            }

            const url = params.toString()
                ? `/api/supplier/get-supplier?${params.toString()}`
                : '/api/supplier/get-supplier';

            const scopedResponse = await fetch(url);
            const result = await scopedResponse.json();

            if (scopedResponse.ok && Array.isArray(result.data)) {
                const mapped = result.data.map((supplier: any) => ({
                    label: supplier.supplier_name,
                    value: supplier.id_supplier,
                }));
                setSupplierOptions([{ label: 'All supplier', value: 'All supplier' }, ...mapped]);
            } else {
                setSupplierOptions([{ label: 'All supplier', value: 'All supplier' }]);
            }
        } catch (error) {
            console.error('Connection error while fetching suppliers:', error);
            setSupplierOptions([{ label: 'All supplier', value: 'All supplier' }]);
        }
    };

    const fetchStocks = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            const effectiveOutletId = user?.role === 'Owner'
                ? null
                : user?.outletId ?? selectedOutletId;
            const trimmedSearch = searchQuery.trim();

            if (trimmedSearch) {
                params.set('search', trimmedSearch);
            }

            if (supplierFilter && supplierFilter !== 'All supplier') {
                params.set('supplierId', supplierFilter);
            }

            if (effectiveOutletId !== null && effectiveOutletId !== undefined) {
                params.set('outletId', String(effectiveOutletId));
            }

            const response = await fetch(`/api/stock/get-stock?${params.toString()}`);
            const result = await response.json();

            if (response.ok && Array.isArray(result.data)) {
                setStocks(result.data);
            } else {
                setStocks([]);
            }
        } catch (error) {
            console.error('Connection error while fetching stocks:', error);
            setStocks([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        updateFilterState();
        fetchStocks();
    }, [user?.outletId, selectedOutletId, searchQuery, supplierFilter]);

    useEffect(() => {
        fetchSuppliers();
    }, [user?.outletId, selectedOutletId]);

    const handleOpenDelete = (id: string) => {
        setSelectedStockId(id);
        setIsDeleteOpen(true);
    };

    const handleCloseDelete = () => {
        setIsDeleteOpen(false);
        setSelectedStockId(null);
    };

    const handleConfirmDelete = async () => {
        if (!selectedStockId) {
            alert('Stock id is missing.');
            return;
        }

        try {
            const response = await fetch('/api/stock/delete-stock', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id: selectedStockId }),
            });

            const result = await response.json();

            if (response.ok) {
                alert(result.message || 'Stock deleted successfully.');
                fetchStocks();
            } else {
                alert(result.message || 'Failed to delete stock.');
            }
        } catch (error) {
            console.error('Failed to delete stock:', error);
            alert('Connection error, please try again later.');
        } finally {
            handleCloseDelete();
        }
    };

    const formatPrice = (value: number | string | null | undefined) => {
        if (value === null || value === undefined || value === '') return '-';
        const numericValue = typeof value === 'string' ? Number(value) : value;
        if (Number.isNaN(numericValue)) return '-';
        return new Intl.NumberFormat('id-ID').format(numericValue);
    };

    return (
        <div className='w-full'>
            <div className="w-full max-w-none px-8 py-6 bg-white-1 rounded-2xl flex flex-col justify-between items-start shadow-sm">
                <div className="w-full flex flex-col gap-6 items-start">
                    <div className="flex justify-between items-center w-full">
                        <div className="flex justify-between items-center w-full">
                        <div className="justify-start flex flex-col gap-1">
                            <h1 className="font-semibold text-lg text-primary-blue">
                                Stock list
                            </h1>
                            <p className="text-sm font-medium text-grey-desc">
                                {hasActiveFilter ? 'Showing result' : 'All stock'}
                            </p>
                        </div>
                        {user?.role === 'Staf Gudang' && (
                            <Link href="/form/stock/add-stock">
                                <CustomButton
                                    variant="primary"
                                    size="lg"
                                    iconPlacement="right"
                                    Icon={Plus}
                                >
                                    Add Stock
                                </CustomButton>
                            </Link>
                        )}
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

                        <Dropdown
                            className="w-64"
                            placeholder="All Supplier"
                            options={supplierOptions}
                            value={supplierFilter}
                            onChange={setSupplierFilter}
                        />
                    </div>
                    <div className="w-full flex flex-col gap-[2px]">
                        {/* Header Tabel */}
                        <div className="bg-white-2 px-3 py-4 self-stretch w-full outline-1 outline-white-3 grid grid-cols-[2.5rem_1.5fr_1fr_1fr_1.25fr_1fr_1.5fr_5.5rem] items-center gap-6 text-grey-desc">
                            <div className="text-sm font-semibold uppercase">No.</div>
                            <div className="text-sm font-semibold uppercase">Name</div>
                            <div className="text-sm font-semibold uppercase">Quantity</div>
                            <div className="text-sm font-semibold uppercase">Stock Reminder</div>
                            <div className="text-sm font-semibold uppercase">Price per Unit (RP)</div>
                            <div className="text-sm font-semibold uppercase">Unit Name</div>
                            <div className="text-sm font-semibold uppercase">Supplier</div>
                            <div className="text-sm font-semibold uppercase"></div>
                        </div>

                        {/* Konten Tabel */}
                        {loading ? (
                            <div className="w-full text-center py-8 text-grey-desc">Loading data...</div>
                        ) : stocks.length > 0 ? (
                            stocks.map((stockItem, index) => (
                                <div key={stockItem.id_daftar_stok} className="px-3 py-4 self-stretch w-full border-b border-white-3 grid grid-cols-[2.5rem_1.5fr_1fr_1fr_1.25fr_1fr_1.5fr_5.5rem] items-center gap-6 text-grey-2">
                                    <div className="text-sm font-medium">{index + 1}.</div>
                                    <div className="text-sm font-medium">{stockItem.stock_name ?? '-'}</div>
                                    <div className="text-sm font-medium">{stockItem.quantity ?? '-'}</div>
                                    <div className="text-sm font-medium">{stockItem.min_stock_reminder ?? '-'}</div>
                                    <div className="text-sm font-medium">{formatPrice(stockItem.price_per_unit)}</div>
                                    <div className="text-sm font-medium">{stockItem.unit_name ?? '-'}</div>
                                    <div className="text-sm font-medium">{stockItem.supplier_name ?? '-'}</div>
                                    <div className="flex justify-end gap-2">
                                        {user?.role === 'Staf Gudang' && (
                                            <>
                                                <Link href={`/form/stock/edit-stock/${stockItem.id_daftar_stok}`}>
                                                    <CustomButton variant="ghost" size="smallIcon" Icon={Pencil} />
                                                </Link>
                                                <CustomButton
                                                    variant="Red"
                                                    size="smallIcon"
                                                    Icon={Trash}
                                                    onClick={() => handleOpenDelete(stockItem.id_daftar_stok)}
                                                />
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <EmptyStateTable
                                title="Stock not found"
                                orangeDesc="Add stock"
                                description=" to create a new stock."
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