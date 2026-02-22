'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { CustomButton } from "@/components/ui/customButton";
import { CustomInput } from "@/components/ui/input";
import Dropdown from '@/components/ui/dropdown';

export default function AddUserPage() {
    const router = useRouter();

    // State untuk form user
    const [name, setName] = useState('');
    const [role, setRole] = useState('All role');
    const [outletId, setOutletId] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [outletOptions, setOutletOptions] = useState<{ label: string; value: string }[]>([]);

    const roleOptions = [
        { label: 'Kepala Gudang', value: 'Kepala Gudang' },
        { label: 'Kepala Purchasing', value: 'Kepala Purchasing' },
        { label: 'Staf Gudang', value: 'Staf Gudang' },
        { label: 'Staf Purchasing', value: 'Staf Purchasing' },
    ];
    
    const fetchOutlets = async () => {
        try {
            const response = await fetch('/api/outlet/get-outlet');
            const result = await response.json();

            if (response.ok && Array.isArray(result.data)) {
                const mapped = result.data.map((outlet: any) => ({
                    label: outlet.outlet_name,
                    value: outlet.id_outlet,
                }));
                setOutletOptions(mapped);
            } else {
                setOutletOptions([]);
            }
        } catch (error) {
            console.error('Connection error while fetching outlets:', error);
            setOutletOptions([]);
        }
    };

    useEffect(() => {
        fetchOutlets();
    }, []);

    // Fungsi untuk menyimpan data user
    const handleSubmitUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
        if (!name) {
            alert('Please fill the Name.');
            setLoading(false);
            return;
        }

        if (!role || role === 'All role') {
            alert('Please select the Role.');
            setLoading(false);
            return;
        }

        if (!email) {
            alert('Please fill the Email.');
            setLoading(false);
            return;
        }

        if (!outletId) {
            alert('Please select the Outlet.');
            setLoading(false);
            return;
        }

        if (!password) {
            alert('Please fill the Password.');
            setLoading(false);
            return;
        }

        const response = await fetch('/api/user/add-user', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                name,
                role,
                email,
                outletId,
                password,
            }),
        });

        const data = await response.json();

        if (response.ok) {
            alert(data.message || 'User created successfully!');
            router.push('/outlet/user');
        } else {
            alert(data.message || 'Failed to save user.');
        }

    } catch (error) {
        console.error('Failed to save user:', error);
        alert('Connection error, please try again later.');
    } finally {
        setLoading(false);
    }
};


    return (
        <div className="w-full self-stretch pt-18 pb-8 bg-white-2 flex flex-col justify-center items-center">
            <div className="w-6xl px-8 py-6 bg-white-1 rounded-2xl flex flex-col justify-center shadow-sm ">
                <form onSubmit={handleSubmitUser} className="w-full flex flex-col gap-6">
                    <div className="w-full flex flex-col gap-1">
                        <h1 className="font-semibold text-base text-primary-blue">User Information</h1>
                        <p className="text-sm font-medium text-grey-desc">Please fill in the information below to add a new user.</p>
                    </div>
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>

                    <div className='flex flex-col w-full gap-4'>
                        <h2 className='text-sm font-semibold text-primary-orange uppercase'>About user</h2>
                        <div className='inline-flex w-full gap-3'>
                            <CustomInput
                                type="text"
                                label="Name*"
                                placeholder="User name"
                                className="w-full"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                            <Dropdown
                                label="Role*"
                                placeholder="Select role"
                                options={roleOptions}
                                value={role}
                                onChange={setRole}
                                required
                            />
                        </div>
                        <Dropdown
                                label="Outlet*"
                                placeholder="Select outlet"
                                options={outletOptions}
                                value={outletId}
                                onChange={setOutletId}
                                required
                            />
                    </div>
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>
                    <div className="flex w-full gap-3">
                        <CustomInput
                            type="email"
                            label="Email*"
                            placeholder="User email"
                            className="w-full"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                        <CustomInput
                            type="password"
                            label="Password*"
                            placeholder="User password"
                            className="w-full"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <div className="flex justify-end mt-8">
                        <CustomButton
                            type="submit"
                            variant="primary"
                            size="lg"
                            disabled={loading}
                            className='w-3xs'
                        >
                            {loading ? 'Saving User...' : 'Save'}
                        </CustomButton>
                    </div>
                </form>
            </div>
        </div>
    );
}