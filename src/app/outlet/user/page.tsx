'use client';

import React, { useState, useEffect } from "react";
import { useParams } from 'next/navigation';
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

export default function UserPage() {
    const [users, setUsers] = useState<any[]>([]);
    const [outletOptions, setOutletOptions] = useState<{ label: string; value: string }[]>([
        { label: 'All outlet', value: 'All outlet' },
    ]);
    const [loading, setLoading] = useState(true);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const params = useParams();
    const outletId = Array.isArray(params.id) ? params.id[0] : params.id;

    // State untuk pencarian dan filter
    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState('All role');
    const [outletFilter, setOutletFilter] = useState('All outlet');
    
    // State untuk teks "All outlet" / "Showing result"
    const [hasActiveFilter, setHasActiveFilter] = useState(false);

    const roleFilterOptions = [
        { label: 'All role', value: 'All role' },
        { label: 'Owner', value: 'Owner' },
        { label: 'Kepala Gudang', value: 'Kepala Gudang' },
        { label: 'Kepala Purchasing', value: 'Kepala Purchasing'},
        { label: 'Staf Gudang', value: 'Staf Gudang'},
        { label: 'Staf Purchasing', value: 'Staf Purchasing'},
    ];

    const fetchUsers = async () => {
        setLoading(true);
        // Tentukan apakah ada filter yang aktif
        const hasFilter =
            searchQuery.length > 0 || roleFilter !== 'All role' || outletFilter !== 'All outlet';
        setHasActiveFilter(hasFilter);

        // Bangun URL dengan parameter filter
        const params = new URLSearchParams();
        if (outletFilter !== 'All outlet') {
            params.append('outletId', outletFilter);
        } else if (outletId) {
            params.append('outletId', outletId);
        }
        if (searchQuery) params.append('search', searchQuery);
        if (roleFilter !== 'All role') params.append('role', roleFilter);
        
        try {
            const response = await fetch(`/api/user/get-users?${params.toString()}`);
            const result = await response.json();
            
            if (response.ok) {
                setUsers(result.data);
            } else {
                console.error("Failed to fetch users:", result.message);
                setUsers([]);
            }
        } catch (error) {
            console.error("Connection error while fetching users:", error);
            setUsers([]);
        } finally {
            setLoading(false);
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

    useEffect(() => {
        fetchUsers();
    }, [outletId, searchQuery, roleFilter, outletFilter]); // Panggil fetchData saat filter berubah

    useEffect(() => {
        fetchOutlets();
    }, []);

    const handleOpenDelete = (id: string) => {
        setSelectedUserId(id);
        setIsDeleteOpen(true);
    };

    const handleCloseDelete = () => {
        setIsDeleteOpen(false);
        setSelectedUserId(null);
    };

    const handleConfirmDelete = async () => {
        if (!selectedUserId) return;

        try {
            const response = await fetch('/api/user/delete-user', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id: selectedUserId }),
            });

            const result = await response.json();

            if (response.ok) {
                alert(result.message || 'User deleted successfully.');
                await fetchUsers();
            } else {
                alert(result.message || 'Failed to delete user.');
            }
        } catch (error) {
            console.error('Failed to delete user:', error);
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
                                User list
                            </h1>
                            <p className="text-sm font-medium text-grey-desc">
                                {hasActiveFilter ? 'Showing result' : 'All user'}
                            </p>
                        </div>
                        <Link href="/form/user/add-user">
                            <CustomButton
                                variant="primary"
                                size="lg"
                                iconPlacement="right"
                                Icon={Plus}
                            >
                                Add user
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

                        <div className="flex gap-3">
                        <Dropdown
                            className="w-48"
                            placeholder="All role"
                            options={roleFilterOptions}
                            value={roleFilter}
                            onChange={setRoleFilter}
                        />
                        <Dropdown
                            className="w-48"
                            placeholder="All Outlet"
                            options={outletOptions}
                            value={outletFilter}
                            onChange={setOutletFilter}
                        />
                        </div>
                        
                    </div>
                    <div className="w-full flex flex-col gap-[2px]">
                        {/* Header Tabel */}
                        <div className="bg-white-2 px-3 py-4 self-stretch w-full outline-1 outline-white-3 grid grid-cols-[2.5rem_1fr_1.5fr_8rem_1fr_5.5rem] items-center gap-6 text-grey-desc">
                            <div className="text-sm font-semibold uppercase">No.</div>
                            <div className="text-sm font-semibold uppercase">Name</div>
                            <div className="text-sm font-semibold uppercase">Email</div>
                            <div className="text-sm font-semibold uppercase">Role</div>
                            <div className="text-sm font-semibold uppercase">Outlet</div>
                            <div className="text-sm font-semibold uppercase"></div>
                        </div>

                        {/* Konten Tabel */}
                        {loading ? (
                            <div className="w-full text-center py-8 text-grey-desc">Loading data...</div>
                        ) : users.length > 0 ? (
                            users.map((userItem, index) => (
                                <div key={userItem.id} className="px-3 py-4 self-stretch w-full border-b border-white-3 grid grid-cols-[2.5rem_1fr_1.5fr_8rem_1fr_5.5rem] items-center gap-6 text-grey-2">
                                    <div className="text-sm font-medium">{index + 1}.</div>
                                    <div className="text-sm font-medium">{userItem.username}</div>
                                    <div className="text-sm font-medium">{userItem.email}</div>
                                    <div className="text-sm font-medium">{userItem.role}</div>
                                    <div className="text-sm font-medium">{userItem.outlet_name || '-'}</div>
                                    {userItem.role === 'Owner' ? (
                                        <div />
                                    ) : (
                                        <div className="flex justify-end gap-2">
                                            <Link href={`/form/user/edit-user/${userItem.id}`}>
                                                <CustomButton variant="ghost" size="smallIcon" Icon={Pencil} />
                                            </Link>
                                            <CustomButton
                                                variant="Red"
                                                size="smallIcon"
                                                Icon={Trash}
                                                onClick={() => handleOpenDelete(userItem.id)}
                                            />
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : (
                            <EmptyStateTable
                                title="User not found"
                                orangeDesc="Add user"
                                description=" to create a new user."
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