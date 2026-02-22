'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { CustomButton } from "@/components/ui/customButton";
import { CustomInput } from "@/components/ui/input";
import Dropdown from '@/components/ui/dropdown';
import { useUser } from '@/context/Usercontext';

export default function AddSupplierPage() {
    const router = useRouter();
    const { user, selectedOutletId, allOutlets } = useUser();

    // State untuk form utama supplier
    const [supplierName, setSupplierName] = useState('');
    const [outletId, setOutletId] = useState('');
    const [supplierCode, setSupplierCode] = useState('');
    const [supplierEmail, setSupplierEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [outletOptions, setOutletOptions] = useState<{ label: string; value: string }[]>([]);

    useEffect(() => {
        const effectiveOutletId = user?.outletId ?? selectedOutletId;

        if (effectiveOutletId === null || effectiveOutletId === undefined) {
            setOutletId('');
            setOutletOptions([]);
            return;
        }

        const outletName =
            user?.outlet?.name ||
            allOutlets?.find((outlet) => outlet.id === effectiveOutletId)?.outlet_name ||
            `Outlet ${effectiveOutletId}`;

        setOutletId(String(effectiveOutletId));
        setOutletOptions([{ label: outletName ?? 'Outlet', value: String(effectiveOutletId) }]);
    }, [user?.outletId, user?.outlet?.name, selectedOutletId, allOutlets]);
    
    // Fungsi untuk menyimpan data supplier
    const handleSubmitSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
        if (!supplierName) {
            alert('Please fill the Supplier Name.');
            setLoading(false);
            return;
        }

        if (!outletId) {
            alert('Please select the Outlet.');
            setLoading(false);
            return;
        }

        if (!supplierCode) {
            alert('Please fill the Supplier Code.');
            setLoading(false);
            return;
        }

        if (!supplierEmail) {
            alert('Please fill the Supplier Email.');
            setLoading(false);
            return;
        }

        const response = await fetch('/api/supplier/add-supplier', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                supplierName,
                outletId,
                supplierCode,
                supplierEmail,
            }),
        });

        const data = await response.json();

        if (response.ok) {
            alert(data.message || 'Supplier created successfully!');
            router.push('/outlet/supplier');
        } else {
            alert(data.message || 'Failed to save supplier.');
        }

    } catch (error) {
        console.error('Failed to save supplier:', error);
        alert('Connection error, please try again later.');
    } finally {
        setLoading(false);
    }
};


    return (
        <div className="w-full self-stretch pt-18 pb-8 bg-white-2 flex flex-col justify-center items-center">
            <div className="w-6xl px-8 py-6 bg-white-1 rounded-2xl flex flex-col justify-center shadow-sm ">
                <form onSubmit={handleSubmitSupplier} className="w-full flex flex-col gap-6">
                    <div className="w-full flex flex-col gap-1">
                        <h1 className="font-semibold text-base text-primary-blue">Supplier Information</h1>
                        <p className="text-sm font-medium text-grey-desc">Please fill in the information below to add a new supplier.</p>
                    </div>
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>

                    <div className='flex flex-col w-full gap-4'>
                        <h2 className='text-sm font-semibold text-primary-orange uppercase'>About supplier</h2>
                        <div className='inline-flex w-full gap-3'>
                            <CustomInput
                                type="text"
                                label="Supplier name*"
                                placeholder="Supplier name"
                                className="w-full"
                                value={supplierName}
                                onChange={(e) => setSupplierName(e.target.value)}
                                required
                            />
                            <Dropdown
                                label="Outlet Name*"
                                placeholder="Outlet name"
                                options={outletOptions}
                                value={outletId}
                                onChange={setOutletId}
                                disabled
                                required
                            />
                        </div>
                    </div>
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>
                    <div className="flex w-full gap-3">
                        <CustomInput
                            type="text"
                            label="Supplier code*"
                            placeholder="Supplier code"
                            className="w-full"
                            value={supplierCode}
                            onChange={(e) => setSupplierCode(e.target.value)}
                            required
                        />
                        <CustomInput
                            type="email"
                            label="Supplier email*"
                            placeholder="Supplier email"
                            className="w-full"
                            value={supplierEmail}
                            onChange={(e) => setSupplierEmail(e.target.value)}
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
                            {loading ? 'Saving Supplier...' : 'Save'}
                        </CustomButton>
                    </div>
                </form>
            </div>
        </div>
    );
}