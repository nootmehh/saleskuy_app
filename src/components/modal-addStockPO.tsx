'use client';

import React, { useState, useEffect } from 'react';
import { CustomButton } from '@/components/ui/customButton';
import { CustomInput } from '@/components/ui/input';
import { Check, Search, X } from 'lucide-react';

interface StockItem {
  id_daftar_stok: string;
  stock_name: string;
  quantity: number;
  price_per_unit: number;
  unit_name: string;
  supplier_name: string;
}

interface StockModalProps {
  isOpen: boolean;
  onCloseAction: () => void;
  onSaveAction: (stocks: StockItem[]) => void;
  outletId: string;
}

export default function StockModal({ isOpen, onCloseAction, onSaveAction, outletId }: StockModalProps) {
  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStocks, setSelectedStocks] = useState<StockItem[]>([]);

  const fetchStocks = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (outletId) params.set('outletId', outletId);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const url = params.toString()
        ? `/api/stock/get-stock?${params.toString()}`
        : '/api/stock/get-stock';

      const response = await fetch(url);
      const result = await response.json();

      if (response.ok && Array.isArray(result.data)) {
        console.log('API Response:', result.data);
        setStocks(result.data.map((item: any) => {
          console.log('Stock item:', item.stock_name, 'Quantity:', item.quantity);
          return {
            ...item,
            price_per_unit: Number(item.price_per_unit) || 0,
            quantity: Number(item.quantity) || 0,
          };
        }));
      } else {
        setStocks([]);
      }
    } catch (error) {
      console.error('Connection error:', error);
      setStocks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStocks();
    }
  }, [isOpen, searchQuery, outletId]);

  const handleSelectStock = (stock: StockItem) => {
    setSelectedStocks(prev => {
      if (prev.find(s => s.id_daftar_stok === stock.id_daftar_stok)) {
        return prev.filter(s => s.id_daftar_stok !== stock.id_daftar_stok);
      } else {
        return [...prev, stock];
      }
    });
  };

  const formatPrice = (price: number) => {
    if (!price && price !== 0) return '-';
    return new Intl.NumberFormat('id-ID', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
    <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-4xl relative">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-primary-blue">Add Stock to Purchase Order</h2>
      <CustomButton variant="ghost" size="smallIcon" onClick={onCloseAction} Icon={X} />
        </div>

        <div className="mb-4">
          <CustomInput
            placeholder="Search stock"
            className="w-full"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            iconLeft={<Search className="h-5 w-5 text-gray-400" />}
          />
        </div>

          <div className="overflow-x-auto">
          <div className="bg-white-2 px-3 py-3 self-stretch w-full border-1 border-white-3 inline-flex justify-start gap-6 text-grey-desc text-sm font-semibold uppercase items-center">
            <div className="w-full">Name</div>
            <div className="w-full">Quantity</div>
            <div className="w-full">Price per unit (Rp)</div>
            <div className="w-full">Unit</div>
            <div className="w-full">Supplier</div>
            <div className="w-70">Select</div>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {loading ? (
              <div className="text-center py-8">Loading...</div>
            ) : stocks.length > 0 ? (
              stocks.map((stock) => {
                const isSelected = selectedStocks.some(s => s.id_daftar_stok === stock.id_daftar_stok);
                return (
                  <div
                    key={stock.id_daftar_stok}
                    className="px-3 py-4 self-stretch w-full border-b border-white-3 inline-flex items-center justify-start gap-6 text-grey-2 text-sm font-medium"
                  >
                    <div className="w-full">{stock.stock_name ?? '-'}</div>
                    <div className="w-full">{stock.quantity ?? 0}</div>
                    <div className="w-full">{formatPrice(stock.price_per_unit)}</div>
                    <div className="w-full">{stock.unit_name ?? '-'}</div>
                    <div className="w-full">{stock.supplier_name ?? '-'}</div>
                    <div className="w-70 items-center justify-center">
                      <label className="relative flex items-center justify-center w-5 h-5 rounded-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectStock(stock)}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                        <span
                          className={` flex items-center justify-center w-full h-full transition-colors rounded-sm duration-150 ${
                            isSelected ? 'bg-primary-orange' : 'bg-transparent border-1 border-grey-2'
                          }`}
                        >
                          {isSelected && <Check size={14} className="text-white-1" />}
                        </span>
                      </label>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8">No stock found.</div>
            )}
          </div>
        </div>

        <div className="flex justify-end mt-6 gap-3">
          <CustomButton variant="ghost" onClick={onCloseAction}>Cancel</CustomButton>
          <CustomButton variant="primary" onClick={() => onSaveAction(selectedStocks)}>Add stock</CustomButton>
        </div>
      </div>
    </div>
  );
}
