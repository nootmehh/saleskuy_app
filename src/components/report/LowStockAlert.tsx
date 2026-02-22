"use client"

import { useState, useEffect } from 'react'
import { AlertTriangle, ShoppingCart } from "lucide-react"

export function LowStockAlerts({ outletId }: { outletId?: number | string }) {
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [creatingIds, setCreatingIds] = useState<number[]>([]);

  // outletId fallback — change this to pass real outlet from parent when available
  const oid = outletId ?? '';

  useEffect(() => {
    let mounted = true;
    const fetchStock = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/stock/get-stock?outletId=${oid}`);
        const body = await res.json();
        if (res.ok && Array.isArray(body.data)) {
          const items = body.data.map((stock: any) => {
            const currentStock = Number(stock.quantity ?? 0);
            const minStock = Number(stock.min_stock_reminder ?? 5);
            let urgency = 'low';
            if (currentStock === 0) urgency = 'critical';
            else if (currentStock < minStock * 0.25) urgency = 'high';
            else if (currentStock < minStock) urgency = 'medium';
            return {
              id: stock.id_daftar_stok,
              name: stock.stock_name,
              currentStock,
              minStock,
              urgency,
            };
          }).filter((it: any) => Number(it.currentStock) < Number(it.minStock));
          if (mounted) setLowStockItems(items);
        } else {
          if (mounted) setLowStockItems([]);
        }
      } catch (e) {
        console.error('fetch stock', e);
        if (mounted) setLowStockItems([]);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchStock();
    return () => { mounted = false };
  }, [oid]);
  const getUrgencyBadge = (urgency: string) => {
    const base = 'inline-block px-2 py-0.5 rounded-full text-xs font-semibold';
    switch (urgency) {
      case 'critical':
        return <span className={`${base} bg-red-100 text-red-800`}>Critical</span>
      case 'high':
        return <span className={`${base} bg-orange-100 text-orange-800`}>High</span>
      case 'medium':
        return <span className={`${base} bg-yellow-100 text-yellow-800`}>Medium</span>
      default:
        return <span className={`${base} bg-gray-100 text-gray-800`}>Low</span>
    }
  }
  return (
    <div className="bg-white-1 border rounded-lg shadow-sm p-4">
      <div className="flex items-center mb-3">
        <AlertTriangle className="mr-2 h-5 w-5 text-orange-500" />
        <h3 className="text-lg font-semibold">Low Stock Alerts</h3>
      </div>

      <div className="space-y-4">
        {lowStockItems.map((item) => (
          <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <button
                  className="font-medium text-left"
                  disabled={creatingIds.includes(item.id)}
                  onClick={async () => {
                    if (creatingIds.includes(item.id)) return;
                    setCreatingIds(prev => [...prev, item.id]);
                    try {
                      const resp = await fetch('/api/outlets/MS/porder/auto-create', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ outletId: oid, rawMaterialId: item.id, quantity: Math.max(item.minStock - item.currentStock, 1) }),
                      });
                      const body = await resp.json();
                      if (resp.ok) {
                        alert(`PO created (id=${body.purchaseOrderId}) for ${item.name}`);
                      } else {
                        console.error('create po failed', body);
                        alert(body?.message || 'Failed to create PO');
                      }
                    } catch (e) {
                      console.error('create po error', e);
                      alert('Failed to create PO');
                    } finally {
                      setCreatingIds(prev => prev.filter(id => id !== item.id));
                    }
                  }}
                >
                  {item.name}
                </button>
                {getUrgencyBadge(item.urgency)}
              </div>
              <p className="text-sm text-gray-600 mt-1">
                Current: {item.currentStock} | Min Required: {item.minStock}
              </p>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                <div
                  className={`h-2 rounded-full ${
                    item.currentStock === 0
                      ? 'bg-red-500'
                      : item.currentStock < item.minStock * 0.5
                        ? 'bg-orange-500'
                        : 'bg-yellow-500'
                  }`}
                  style={{
                    width: `${Math.min((item.currentStock / item.minStock) * 100, 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
