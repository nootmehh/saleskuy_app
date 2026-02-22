'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

import { CustomButton } from "@/components/ui/customButton";
import { CustomInput } from "@/components/ui/input";
import Dropdown from '@/components/ui/dropdown';
import { useUser } from '@/context/Usercontext';

const unitOptions = [
    { label: 'pcs', value: 'pcs' },
    { label: 'pack', value: 'pack' },
    { label: 'box', value: 'box' },
    { label: 'kg', value: 'kg' },
    { label: 'g', value: 'g' },
    { label: 'l', value: 'l' },
    { label: 'ml', value: 'ml' },
    { label: 'meter', value: 'meter' },
    { label: 'other', value: 'other' },
];

export default function EditStockPage() {
    const router = useRouter();
    const { user, selectedOutletId } = useUser();
    const params = useParams();
    const stockId = Array.isArray(params.id) ? params.id[0] : params.id;

    // State untuk form utama stock
    const [stockName, setStockName] = useState('');
    const [supplierId, setSupplierId] = useState('');
    const [pricePerUnit, setPricePerUnit] = useState('');
    const [unitOption, setUnitOption] = useState('');
    const [customUnitName, setCustomUnitName] = useState('');
    const [minStockReminder, setMinStockReminder] = useState('5');
    const [loading, setLoading] = useState(false);
    const [supplierOptions, setSupplierOptions] = useState<{ label: string; value: string }[]>([]);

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

            const response = await fetch(url);
            const result = await response.json();

            if (response.ok && Array.isArray(result.data)) {
                const mapped = result.data.map((supplier: any) => ({
                    label: supplier.supplier_name,
                    value: supplier.id_supplier,
                }));
                setSupplierOptions(mapped);
            } else {
                setSupplierOptions([]);
            }
        } catch (error) {
            console.error('Connection error while fetching suppliers:', error);
            setSupplierOptions([]);
        }
    };

    useEffect(() => {
        fetchSuppliers();
    }, [user?.role, user?.outletId, selectedOutletId]);

    useEffect(() => {
        const fetchStock = async () => {
            if (!stockId) {
                alert('Stock id is missing.');
                return;
            }

            try {
                const response = await fetch(`/api/stock/get-stock-id?id=${stockId}`);
                const result = await response.json();

                if (response.ok && result.data) {
                    const fetchedUnit = result.data.unit_name ?? '';
                    const unitMatch = unitOptions.find((unit) => unit.value === fetchedUnit);

                    setStockName(result.data.stock_name ?? '');
                    setSupplierId(result.data.id_supplier ?? '');
                    setPricePerUnit(String(result.data.price_per_unit ?? ''));
                    setMinStockReminder(String(result.data.min_stock_reminder ?? '5'));

                    if (unitMatch) {
                        setUnitOption(unitMatch.value);
                        setCustomUnitName('');
                    } else if (fetchedUnit) {
                        setUnitOption('other');
                        setCustomUnitName(fetchedUnit);
                    }
                } else {
                    alert(result.message || 'Failed to load stock.');
                }
            } catch (error) {
                console.error('Failed to load stock:', error);
                alert('Connection error, please try again later.');
            }
        };

        fetchStock();
    }, [stockId]);

    const handleSubmitStock = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (!stockName) {
                alert('Please fill the Stock Name.');
                setLoading(false);
                return;
            }

            if (!supplierId) {
                alert('Please select the Supplier.');
                setLoading(false);
                return;
            }

            if (!pricePerUnit) {
                alert('Please fill the Price per Unit.');
                setLoading(false);
                return;
            }

            if (!unitOption) {
                alert('Please select the Unit Name.');
                setLoading(false);
                return;
            }

            const resolvedUnitName = unitOption === 'other' ? customUnitName.trim() : unitOption;
            if (!resolvedUnitName) {
                alert('Please fill the Unit Name.');
                setLoading(false);
                return;
            }

            if (!minStockReminder) {
                alert('Please fill the Min Stock Reminder.');
                setLoading(false);
                return;
            }

            const response = await fetch('/api/stock/edit-stock', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id: stockId,
                    stockName,
                    supplierId,
                    pricePerUnit,
                    unitName: resolvedUnitName,
                    minStockReminder,
                }),
            });

            const data = await response.json();

            if (response.ok) {
                alert(data.message || 'Stock updated successfully!');
                router.push('/outlet/stock-list');
            } else {
                alert(data.message || 'Failed to save stock.');
            }
        } catch (error) {
            console.error('Failed to save stock:', error);
            alert('Connection error, please try again later.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full self-stretch pt-18 pb-8 bg-white-2 flex flex-col justify-center items-center">
            <div className="w-6xl px-8 py-6 bg-white-1 rounded-2xl flex flex-col justify-center shadow-sm ">
                <form onSubmit={handleSubmitStock} className="w-full flex flex-col gap-6">
                    <div className="w-full flex flex-col gap-1">
                        <h1 className="font-semibold text-base text-primary-blue">Stock Information</h1>
                        <p className="text-sm font-medium text-grey-desc">Please fill in the information below to edit the stock.</p>
                    </div>
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>

                    <div className='flex flex-col w-full gap-4'>
                        <h2 className='text-sm font-semibold text-primary-orange uppercase'>About stock</h2>
                        <div className='inline-flex w-full gap-3'>
                            <CustomInput
                                type="text"
                                label="Stock name*"
                                placeholder="Stock name"
                                className="w-full"
                                value={stockName}
                                onChange={(e) => setStockName(e.target.value)}
                                required
                            />
                            <Dropdown
                                label="Supplier*"
                                placeholder="Select supplier"
                                options={supplierOptions}
                                value={supplierId}
                                onChange={setSupplierId}
                                required
                            />
                        </div>
                    </div>
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>
                    <div className="flex w-full gap-3">
                        <CustomInput
                            type="number"
                            label="Price per Unit*"
                            placeholder="0.00"
                            className="w-full"
                            value={pricePerUnit}
                            onChange={(e) => setPricePerUnit(e.target.value)}
                            min="0"
                            step="0.01"
                            required
                        />
                        <Dropdown
                            label="Unit Name*"
                            placeholder="Select unit"
                            options={unitOptions}
                            value={unitOption}
                            onChange={setUnitOption}
                            required
                        />
                    </div>
                    {unitOption === 'other' && (
                        <CustomInput
                            type="text"
                            label="Custom unit name*"
                            placeholder="Unit name"
                            className="w-full"
                            value={customUnitName}
                            onChange={(e) => setCustomUnitName(e.target.value)}
                            required
                        />
                    )}
                    <CustomInput
                        type="number"
                        label="Min stock reminder*"
                        placeholder="5"
                        className="w-full"
                        value={minStockReminder}
                        onChange={(e) => setMinStockReminder(e.target.value)}
                        min="0"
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
                            {loading ? 'Updating Stock...' : 'Edit'}
                        </CustomButton>
                    </div>
                </form>
            </div>
        </div>
    );
}