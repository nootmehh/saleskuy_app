'use client';

import React, { useState, useEffect } from "react";
import Link from 'next/link';

import { CustomButton } from "@/components/ui/customButton";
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

export default function OutletPage() {
    const [outlets, setOutlets] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [selectedOutletId, setSelectedOutletId] = useState<string | null>(null);

    // State untuk pencarian dan filter
    const [searchQuery, setSearchQuery] = useState('');
    const [outletStatusFilter, setOutletStatusFilter] = useState('All status');
    
    // State untuk teks "All outlet" / "Showing result"
    const [hasActiveFilter, setHasActiveFilter] = useState(false);

    const outletFilterOptions = [
        { label: 'All status', value: 'All status' },
        { label: 'Open', value: 'Open' },
        { label: 'Close', value: 'Close' },
    ];
    
    const truncateAddress = (address: string, maxLength: number) => {
        if (!address || address.length <= maxLength) return address;
        return address.slice(0, maxLength) + '...';
    };

    const fetchOutlets = async () => {
        setLoading(true);
        // Tentukan apakah ada filter yang aktif
        const hasFilter = searchQuery.length > 0 || outletStatusFilter !== 'All status';
        setHasActiveFilter(hasFilter);

        // Bangun URL dengan parameter filter
        const params = new URLSearchParams();
        if (searchQuery) params.append('search', searchQuery);
        if (outletStatusFilter !== 'All status') params.append('status', outletStatusFilter);
        
        try {
            const response = await fetch(`/api/outlet/get-outlet?${params.toString()}`);
            const result = await response.json();
            
            if (response.ok) {
                setOutlets(result.data);
            } else {
                console.error("Failed to fetch outlets:", result.message);
                setOutlets([]);
            }
        } catch (error) {
            console.error("Connection error while fetching outlets:", error);
            setOutlets([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOutlets();
    }, [searchQuery, outletStatusFilter]); // Panggil fetchData saat filter berubah

    const handleOpenDelete = (id: string) => {
        setSelectedOutletId(id);
        setIsDeleteOpen(true);
    };

    const handleCloseDelete = () => {
        setIsDeleteOpen(false);
        setSelectedOutletId(null);
    };

    const handleConfirmDelete = async () => {
        if (!selectedOutletId) return;

        try {
            const response = await fetch('/api/outlet/delete-outlet', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id: selectedOutletId }),
            });

            const result = await response.json();

            if (response.ok) {
                alert(result.message || 'Outlet deleted successfully.');
                await fetchOutlets();
            } else {
                alert(result.message || 'Failed to delete outlet.');
            }
        } catch (error) {
            console.error('Failed to delete outlet:', error);
            alert('Connection error, please try again later.');
        } finally {
            handleCloseDelete();
        }
    };

    return (
        <div className='w-full'>
            <div className="w-full px-8 py-6 bg-white-1 rounded-2xl inline-flex flex-col justify-between items-start shadow-sm">
                <div className="w-full flex flex-col gap-6 items-center justify-center">
                    <div className="flex justify-between items-center w-full">
                        <div className="justify-start flex flex-col gap-1">
                            <h1 className="font-semibold text-lg text-primary-blue">
                                Outlet list
                            </h1>
                            <p className="text-sm font-medium text-grey-desc">
                                {hasActiveFilter ? 'Showing result' : 'All outlet'}
                            </p>
                        </div>
                        <Link href="/form/outlet/add-outlet">
                            <CustomButton
                                variant="primary"
                                size="lg"
                                iconPlacement="right"
                                Icon={Plus}
                            >
                                Add outlet
                            </CustomButton>
                        </Link>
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
                            placeholder="All status"
                            options={outletFilterOptions}
                            value={outletStatusFilter}
                            onChange={setOutletStatusFilter}
                        />
                    </div>
                    <div className="w-full flex flex-col gap-[2px]">
                        {/* Header Tabel */}
                        <div className="bg-white-2 px-3 py-4 self-stretch w-full outline-1 outline-white-3 grid grid-cols-[2.5rem_1fr_1.5fr_8rem_5.5rem] items-center gap-6 text-grey-desc">
                            <div className="text-sm font-semibold uppercase">No.</div>
                            <div className="text-sm font-semibold uppercase">Outlet Name</div>
                            <div className="text-sm font-semibold uppercase">Address</div>
                            <div className="text-sm font-semibold uppercase">Status</div>
                            <div className="text-sm font-semibold uppercase "></div>
                        </div>

                        {/* Konten Tabel */}
                        {loading ? (
                            <div className="w-full text-center py-8 text-grey-desc">Loading data...</div>
                        ) : outlets.length > 0 ? (
                            outlets.map((outlet, index) => (
                                <div key={outlet.id_outlet} className="px-3 py-4 self-stretch w-full border-b border-white-3 grid grid-cols-[2.5rem_1fr_1.5fr_8rem_5.5rem] items-center gap-6 text-grey-2">
                                    <div className="text-sm font-medium">{index + 1}.</div>
                                    <div className="text-sm font-medium">{outlet.outlet_name}</div>
                                    <div className="text-sm font-medium">{truncateAddress(outlet.outlet_address, 40)}</div>
                                    <div className="flex items-center">
                                        <div className={`px-1.5 py-0.5 rounded-md text-sm font-medium ${
                                        outlet.outlet_status === 'Open' ? 'bg-bg-state-green text-state-green' : 'bg-bg-state-red text-state-red'
                                        }`}>
                                        {outlet.outlet_status}
                                    </div>
                                    </div>
                                    <div className="flex justify-end gap-2">
                                        <Link href={`/form/outlet/edit-outlet/${outlet.id_outlet}`}>
                                            <CustomButton variant="ghost" size="smallIcon" Icon={Pencil} />
                                        </Link>
                                        <CustomButton
                                            variant="Red"
                                            size="smallIcon"
                                            Icon={Trash}
                                            onClick={() => handleOpenDelete(outlet.id_outlet)}
                                        />
                                    </div>
                                </div>
                            ))
                        ) : (
                            <EmptyStateTable
                                title="Outlet not found"
                                orangeDesc="Add outlet"
                                description=" to create a new outlet."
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