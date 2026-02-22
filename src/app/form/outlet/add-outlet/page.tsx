'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { CustomButton } from "@/components/ui/customButton";
import { CustomInput } from "@/components/ui/input";
import Dropdown from '@/components/ui/dropdown';

import { useUser } from '@/context/Usercontext';


export default function AddOutletPage() {
    const { user } = useUser();
    const router = useRouter();

    // State untuk form utama outlet
    const [outletName, setOutletName] = useState('');
    const [outletStatus, setOutletStatus] = useState('Open');
    const [outletAddress, setOutletAddress] = useState('');
    const [loading, setLoading] = useState(false);

    const statusOptions = [
        { label: 'Open', value: 'Open' },
        { label: 'Close', value: 'Close' },
    ];
    
    // Fungsi untuk menyimpan data outlet
    const handleSubmitOutlet = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
        if (!outletName) {
            alert('Please fill the Outlet Name.');
            setLoading(false);
            return;
        }

        if (!outletAddress) {
            alert('Please fill the Outlet Address.');
            setLoading(false);
            return;
        }

        if (!outletStatus) {
            alert('Please select the Outlet Status.');
            setLoading(false);
            return;
        }

        const response = await fetch('/api/outlet/add-outlet', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                outletName,
                outletStatus,
                outletAddress,
            }),
        });

        const data = await response.json();

        if (response.ok) {
            alert(data.message || 'Outlet created successfully!');
            router.push('/outlet');
        } else {
            alert(data.message || 'Failed to save outlet.');
        }

    } catch (error) {
        console.error('Failed to save outlet:', error);
        alert('Connection error, please try again later.');
    } finally {
        setLoading(false);
    }
};


    return (
        <div className="w-full self-stretch pt-18 pb-8 bg-white-2 flex flex-col justify-center items-center">
            <div className="w-6xl px-8 py-6 bg-white-1 rounded-2xl flex flex-col justify-center shadow-sm ">
                <form onSubmit={handleSubmitOutlet} className="w-full flex flex-col gap-6">
                    <div className="w-full flex flex-col gap-1">
                        <h1 className="font-semibold text-base text-primary-blue">Outlet Information</h1>
                        <p className="text-sm font-medium text-grey-desc">Please fill in the information below to add a new outlet.</p>
                    </div>
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>

                    <div className='flex flex-col w-full gap-4'>
                        <h2 className='text-sm font-semibold text-primary-orange uppercase'>About outlet</h2>
                        <div className='inline-flex w-full gap-3'>
                            <CustomInput
                                type="text"
                                label="Outlet name*"
                                placeholder="Your outlet name"
                                className="w-full"
                                value={outletName}
                                onChange={(e) => setOutletName(e.target.value)}
                                required
                            />
                            <Dropdown
                                label="Outlet Status*"
                                placeholder="Select one"
                                options={statusOptions}
                                value={outletStatus}
                                onChange={setOutletStatus}
                                required
                            />
                        </div>
                    </div>
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>
                    <CustomInput
                        type="text"
                        label="Outlet Address*"
                        placeholder="Your outlet address"
                        className="w-full"
                        value={outletAddress}
                        onChange={(e) => setOutletAddress(e.target.value)}
                        required
                    />

                    <div className="flex justify-end mt-8">
                        <CustomButton
                            type="submit"
                            variant="primary"
                            size="lg"
                            disabled={loading}
                            className='w-3xs'
                        >
                            {loading ? 'Saving Outlet...' : 'Save'}
                        </CustomButton>
                    </div>
                </form>
            </div>
        </div>
    );
}