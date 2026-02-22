'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

import { CustomButton } from "@/components/ui/customButton";
import { CustomInput } from "@/components/ui/input";
import { DateInput } from '@/components/ui/dateInput';
import StockModal from '@/components/modal-addStockPO';

import { useUser } from '@/context/Usercontext';
import { Plus, Trash } from 'lucide-react';


export default function EditPOPage() {
    const { user, selectedOutletId, allOutlets } = useUser();
    const router = useRouter();
    const params = useParams();
    const poId = Array.isArray(params.id) ? params.id[0] : params.id;

    // State untuk form purchase order
    const [orderNo, setOrderNo] = useState('');
    const [issueDate, setIssueDate] = useState<Date>(() => new Date());
    const [loading, setLoading] = useState(false);
    const [fetchLoading, setFetchLoading] = useState(true);
    const [showProductModal, setShowProductModal] = useState(false);
    const [selectedStocks, setSelectedStocks] = useState<any[]>([]);
    const [outletId, setOutletId] = useState<string>('');

    const outletName = useMemo(() => {
        if (user?.role === 'Owner') {
            return 'All outlets';
        }

        return (
            user?.outlet?.name ||
            allOutlets?.find((outlet) => outlet.id === selectedOutletId)?.outlet_name ||
            ''
        );
    }, [user?.role, user?.outlet?.name, allOutlets, selectedOutletId]);

    const effectiveOutletId = useMemo(() => {
        if (user?.role === 'Owner') {
            return '';
        }
        return String(user?.outletId ?? selectedOutletId ?? '');
    }, [user?.role, user?.outletId, selectedOutletId]);

    // Fetch existing PO data
    useEffect(() => {
        const fetchPOData = async () => {
            if (!poId) return;

            try {
                setFetchLoading(true);
                const response = await fetch(`/api/order/get-po-id?id=${poId}`);
                const result = await response.json();

                if (response.ok && result.data) {
                    const po = result.data;
                    setOrderNo(po.order_number || '');
                    setIssueDate(po.order_date ? new Date(po.order_date) : new Date());
                    setOutletId(po.outlet_id || '');

                    // Map items to selected stocks format
                    const stocks = po.items.map((item: any) => ({
                        id_daftar_stok: item.id_daftar_stok,
                        stock_name: item.stock_name,
                        price_per_unit: item.price_per_unit,
                        unit_name: item.unit_name,
                        supplier_name: item.supplier_name,
                        quantity: item.quantity,
                    }));
                    setSelectedStocks(stocks);
                } else {
                    alert(result.message || 'Failed to fetch purchase order data.');
                    router.push('/outlet/purchase-order');
                }
            } catch (error) {
                console.error('Error fetching PO data:', error);
                alert('An error occurred while fetching purchase order data.');
                router.push('/outlet/purchase-order');
            } finally {
                setFetchLoading(false);
            }
        };

        fetchPOData();
    }, [poId, router]);

    const handleAddStocks = (stocks: any[]) => {
        setSelectedStocks(stocks);
        setShowProductModal(false);
    };

    const handleQuantityChange = (stockId: string, quantity: number) => {
        setSelectedStocks(prev => 
            prev.map(stock => 
                stock.id_daftar_stok === stockId 
                    ? { ...stock, quantity: quantity || 0 }
                    : stock
            )
        );
    };

    const handleRemoveStock = (stockId: string) => {
        setSelectedStocks(prev => prev.filter(stock => stock.id_daftar_stok !== stockId));
    };

    const formatPrice = (value: number | string | null | undefined) => {
        if (value === null || value === undefined || value === '') return '-';
        const numericValue = typeof value === 'string' ? Number(value) : value;
        if (Number.isNaN(numericValue)) return '-';
        return new Intl.NumberFormat('id-ID').format(numericValue);
    };

    const calculateTotal = () => {
        return selectedStocks.reduce((total, stock) => {
            const quantity = stock.quantity || 0;
            const price = stock.price_per_unit || 0;
            return total + (quantity * price);
        }, 0);
    };
    
    // Fungsi untuk update data PO
    const handleSubmitPO = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (!orderNo.trim()) {
                alert('Please fill the Order No.');
                return;
            }

            if (selectedStocks.length === 0) {
                alert('Please add at least one stock item to the purchase order.');
                return;
            }

            // Validasi bahwa semua stock memiliki quantity > 0
            const invalidStocks = selectedStocks.filter(s => !s.quantity || s.quantity <= 0);
            if (invalidStocks.length > 0) {
                alert('All stock items must have a quantity greater than 0.');
                return;
            }

            const total = calculateTotal();

            const response = await fetch('/api/order/edit-po', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id: poId,
                    orderNumber: orderNo,
                    outletId: outletId || effectiveOutletId || null,
                    issueDate: issueDate.toISOString(),
                    stocks: selectedStocks.map(stock => ({
                        id_daftar_stok: stock.id_daftar_stok,
                        quantity: stock.quantity || 0
                    })),
                    totalValue: total
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || 'Failed to update purchase order.');
                return;
            }

            alert('Purchase order updated successfully!');
            router.push('/outlet/purchase-order');
        } catch (error) {
            console.error('Error updating purchase order:', error);
            alert('An error occurred while updating the purchase order. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (fetchLoading) {
        return (
            <div className="w-full self-stretch pt-18 pb-8 bg-white-2 flex flex-col justify-center items-center">
                <div className="w-6xl px-8 py-6 bg-white-1 rounded-2xl flex flex-col justify-center shadow-sm">
                    <div className="w-full text-center py-8 text-grey-desc">Loading purchase order data...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full self-stretch pt-18 pb-8 bg-white-2 flex flex-col justify-center items-center">
            <div className="w-6xl px-8 py-6 bg-white-1 rounded-2xl flex flex-col justify-center shadow-sm ">
                <form onSubmit={handleSubmitPO} className="w-full flex flex-col gap-6">
                    <div className="w-full flex flex-col gap-1">
                        <h1 className="font-semibold text-base text-primary-blue">Edit Purchase Order</h1>
                        <p className="text-sm font-medium text-grey-desc">Update the information below to modify the purchase order.</p>
                    </div>
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>

                    <div className='flex flex-col w-full gap-4'>
                        <h2 className='text-sm font-semibold text-primary-orange uppercase'>Order detail</h2>
                        <div className='inline-flex w-full gap-3'>
                            <CustomInput
                                type="text"
                                label="Order Number*"
                                placeholder="PO-0001"
                                className="w-full"
                                value={orderNo}
                                onChange={(e) => setOrderNo(e.target.value)}
                                required
                            />
                            <CustomInput
                                type="text"
                                label="Outlet Name*"
                                placeholder="Outlet name"
                                className="w-full"
                                value={outletName}
                                disabled
                                required
                            />
                        </div>
                    </div>
                    
                    <DateInput
                        label="Issue Date"
                        placeholder="Select date"
                        value={issueDate}
                        onChange={(date) => date && setIssueDate(date)}
                    />
                    <div className="self-stretch h-0 outline-[1.50px] outline-offset-[-0.75px] outline-white-3"></div>

                    <div className='inline-flex w-full justify-between items-center'>
                        <p className='font-medium text-sm text-grey-desc'>Product Details</p>
                        <CustomButton
                            type="button"
                            variant={'primary'}
                            size={'sm'}
                            iconPlacement='right'
                            Icon={Plus}
                            onClick={() => setShowProductModal(true)}
                        >Add Product</CustomButton>
                    </div>

                    <div className='flex flex-col gap-0'>
                        <div className="bg-white-2 px-3 py-3 self-stretch w-full outline-1 outline-white-3 grid grid-cols-[3rem_2fr_1fr_1fr_1.5fr_1.5fr_4rem] gap-6 text-grey-desc text-sm font-semibold uppercase items-center">
                            <div>No.</div>
                            <div>Stock Name</div>
                            <div>Amount</div>
                            <div>Unit</div>
                            <div>Price per Unit (Rp)</div>
                            <div>Total (Rp)</div>
                            <div></div>
                        </div>
                        {selectedStocks.length === 0 ? (
                            <div className="w-full text-center py-8 text-grey-desc font-medium">No stock added yet.</div>
                        ) : (
                            selectedStocks.map((stock, index) => (
                                <div key={stock.id_daftar_stok} className="px-3 py-3 self-stretch w-full border-b border-white-3 grid grid-cols-[3rem_2fr_1fr_1fr_1.5fr_1.5fr_4rem] gap-6 items-center text-grey-2 text-sm font-medium">
                                    <div>{index + 1}.</div>
                                    <div>{stock.stock_name ?? '-'}</div>
                                    <div>
                                        <CustomInput
                                            type="number"
                                            className='w-full'
                                            placeholder='0'
                                            min="0"
                                            value={stock.quantity || ''}
                                            onChange={(e) => handleQuantityChange(stock.id_daftar_stok, Number(e.target.value))}
                                        />
                                    </div>
                                    <div>{stock.unit_name ?? '-'}</div>
                                    <div>{formatPrice(stock.price_per_unit)}</div>
                                    <div>{formatPrice((stock.quantity || 0) * (stock.price_per_unit || 0))}</div>
                                    <div className="flex justify-end">
                                        <CustomButton
                                            type="button"
                                            variant="Red"
                                            size="smallIcon"
                                            Icon={Trash}
                                            onClick={() => handleRemoveStock(stock.id_daftar_stok)}
                                        />
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                    <div className='w-full justify-end flex flex-col items-end gap-3'>
                        <div className='w-72 justify-between inline-flex items-center gap-4 text-base font-medium text-primary-orange'>
                            <div className='text-grey-desc'>Total</div>
                            <span>{formatPrice(calculateTotal())}</span>
                        </div>
                    </div>
                    

                    <div className="flex justify-end mt-8">
                        <CustomButton
                            type="submit"
                            variant="primary"
                            size="lg"
                            disabled={loading}
                            className='w-3xs'
                        >
                            {loading ? 'Updating Purchase Order...' : 'Update Purchase Order'}
                        </CustomButton>
                    </div>
                </form>
            </div>
            <StockModal
                isOpen={showProductModal}
                onCloseAction={() => setShowProductModal(false)}
                onSaveAction={handleAddStocks}
                outletId={effectiveOutletId}
            />
        </div>
    );
}
