'use client';

import { useState, useEffect } from 'react';
import { Line, Bar, Pie } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Tooltip,
    Legend,
} from 'chart.js';
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend);
import { useRouter, useParams } from 'next/navigation';
import { useUser } from '@/context/Usercontext';
import { CircleAlert, Clock, Package, Sparkle } from 'lucide-react';
import { LowStockAlerts } from '@/components/report/LowStockAlert';
import Dropdown from '@/components/ui/dropdown';

function timeAgo(d: Date | string | null | undefined) {
    if (!d) return '';
    const date = (d instanceof Date) ? d : new Date(d);
    const diff = Date.now() - date.getTime();
    const sec = Math.floor(diff / 1000);
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const days = Math.floor(hr / 24);
    return `${days}d ago`;
}

function percentInfo(n: number | null, invert = false) {
    if (n === null) return { text: '—', className: 'text-grey-desc' };
    const sign = n > 0 ? '+' : '';
    // invert: when true, positive numbers are bad (e.g., low stock increased)
    const className = invert ? (n > 0 ? 'text-state-red' : 'text-primary-orange') : (n > 0 ? 'text-primary-orange' : 'text-state-red');
    return { text: `${sign}${n}%`, className };
}



export default function ReportPage() {
    const router = useRouter();
    const params = useParams();
    const ctx = useUser();
    const user = ctx?.user;
    const allOutlets = ctx?.allOutlets || [];
    // Owner can select outlet, others are fixed
    const isOwner = user?.role === 'Owner';
    const [selectedOutletId, setSelectedOutletId] = useState<string>(() => {
        if (isOwner && allOutlets.length > 0) return String(allOutlets[0].id);
        return String(ctx?.selectedOutletId || '');
    });
    const selectedOutlet = allOutlets.find((o: any) => o.id === selectedOutletId);
    const outletId = selectedOutletId;


    // Dummy KPI values
    const supplierCount = 8;
    const stockCount = 120;
    const poCount = 34;
    const returnCount = 7;
    const finishedCount = 120;
    const lowStockCount = 5;
    const finishedDeltaPercent = 12;
    const lowDeltaPercent = 3;

    // Dummy chart data
    const poValueData = {
        labels: ['2025-11', '2025-12', '2026-01', '2026-02'],
        datasets: [{
            label: 'PO Value',
            data: [12000000, 15000000, 11000000, 17000000],
            borderColor: '#2563eb',
            backgroundColor: 'rgba(37,99,235,0.2)',
            tension: 0.3,
        }],
    };
    const returnValueData = {
        labels: ['2025-11', '2025-12', '2026-01', '2026-02'],
        datasets: [{
            label: 'Return Value',
            data: [2000000, 2500000, 1800000, 2200000],
            borderColor: '#f59e42',
            backgroundColor: 'rgba(245,158,66,0.2)',
            tension: 0.3,
        }],
    };

    // Dummy activities with dates within last 3 days
    const now = new Date();
    const activities = [
        {
            id: 'po-201',
            type: 'Purchase Order',
            title: 'PO-201',
            subtitle: 'Total: Rp12,000,000',
            date: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        },
        {
            id: 'return-77',
            type: 'Return Order',
            title: 'Return-77',
            subtitle: 'Total: Rp2,000,000',
            date: new Date(now.getTime() - 1.5 * 24 * 60 * 60 * 1000), // 1.5 days ago
        },
        {
            id: 'stock-301',
            type: 'Stock Item',
            title: 'Gula Pasir',
            subtitle: 'Qty: 40',
            date: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        },
        {
            id: 'po-202',
            type: 'Purchase Order',
            title: 'PO-202',
            subtitle: 'Total: Rp17,000,000',
            date: new Date(now.getTime() - 0.7 * 24 * 60 * 60 * 1000), // ~17 hours ago
        },
        {
            id: 'stock-302',
            type: 'Stock Item',
            title: 'Tepung Terigu',
            subtitle: 'Qty: 25',
            date: new Date(now.getTime() - 0.3 * 24 * 60 * 60 * 1000), // ~7 hours ago
        },
    ];


    // ...existing code...



    // ...existing code...

    const finPct = percentInfo(finishedDeltaPercent, false);
    const lowPct = percentInfo(lowDeltaPercent, true);

    return (
        <div className="w-full min-h-screen bg-linear-to-br from-white-2 to-white-1 py-8 px-0 md:px-8">
            <div className="max-w-7xl mx-auto flex flex-col gap-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
                    <div className="flex flex-col gap-1">
                        <h1 className="font-bold text-2xl text-primary-blue tracking-tight">
                            Outlet Dashboard
                        </h1>
                        <span className="text-grey-desc font-medium text-base">
                            {selectedOutlet?.outlet_name || user?.business?.businessName}
                        </span>
                    </div>
                    {isOwner && (
                        <Dropdown
                            className="w-72"
                            placeholder="Select Outlet"
                            options={allOutlets.map((o: any) => ({ label: o.outlet_name, value: o.id }))}
                            value={selectedOutletId}
                            onChange={setSelectedOutletId}
                        />
                    )}
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                    <div className="bg-white-1 rounded-xl border border-white-3 p-4 flex flex-col gap-1 shadow-sm items-center">
                        <span className="font-medium text-xs text-grey-desc">Suppliers</span>
                        <span className="font-bold text-2xl text-primary-blue">{supplierCount ?? '—'}</span>
                    </div>
                    <div className="bg-white-1 rounded-xl border border-white-3 p-4 flex flex-col gap-1 shadow-sm items-center">
                        <span className="font-medium text-xs text-grey-desc">Stock Items</span>
                        <span className="font-bold text-2xl text-primary-blue">{stockCount ?? '—'}</span>
                    </div>
                    <div className="bg-white-1 rounded-xl border border-white-3 p-4 flex flex-col gap-1 shadow-sm items-center">
                        <span className="font-medium text-xs text-grey-desc">Purchase Orders</span>
                        <span className="font-bold text-2xl text-primary-blue">{poCount ?? '—'}</span>
                    </div>
                    <div className="bg-white-1 rounded-xl border border-white-3 p-4 flex flex-col gap-1 shadow-sm items-center">
                        <span className="font-medium text-xs text-grey-desc">Returns</span>
                        <span className="font-bold text-2xl text-primary-blue">{returnCount ?? '—'}</span>
                    </div>
                    {/* Users KPI card removed */}
                </div>

                {/* Analytics Charts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                    <div className="bg-white-1 rounded-xl border border-white-3 p-4">
                        <div className="font-semibold mb-2">Purchase Order Value Over Time</div>
                        {poValueData && poValueData.labels.length > 0 ? (
                            <Line data={poValueData} options={{responsive:true, plugins:{legend:{display:false}}}} />
                        ) : poValueData ? (
                            <div className="text-xs text-grey-desc">No data available</div>
                        ) : (
                            <div className="text-xs text-grey-desc">Loading...</div>
                        )}
                    </div>
                    <div className="bg-white-1 rounded-xl border border-white-3 p-4">
                        <div className="font-semibold mb-2">Returns Over Time</div>
                        {returnValueData && returnValueData.labels.length > 0 ? (
                            <Line data={returnValueData} options={{responsive:true, plugins:{legend:{display:false}}}} />
                        ) : returnValueData ? (
                            <div className="text-xs text-grey-desc">No data available</div>
                        ) : (
                            <div className="text-xs text-grey-desc">Loading...</div>
                        )}
                    </div>
                    {/* Supplier Contribution chart removed */}
                </div>

                {/* Activity & Low Stock Alert Section */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
                    {/* Recent Activity */}
                    <div className="col-span-2 bg-white-1 rounded-xl border border-white-3 p-6 flex flex-col gap-4 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                            <span className="font-semibold text-lg text-primary-blue">Recent Activity</span>
                        </div>
                        <div className="w-full space-y-3">
                            {activities && activities.length > 0 ? (
                                activities.map((a: any) => (
                                    <div key={a.id} className="w-full flex bg-white-2 rounded-lg p-4 border border-white-3 items-center justify-between hover:shadow">
                                        <div className="flex flex-col gap-1">
                                            <span className="inline-block text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-white-3 text-grey-desc">{a.type}</span>
                                            <span className="font-medium text-base text-grey-2 mt-1">{a.title}</span>
                                            {a.subtitle ? (
                                                <span className="font-medium text-xs mt-1 text-primary-orange">{a.subtitle}</span>
                                            ) : null}
                                        </div>
                                        <div className="font-medium text-sm text-grey-desc rounded inline-flex gap-1 items-center">
                                            <Clock className="w-4 h-4 text-grey-desc" /> {timeAgo(a.date)}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-6 text-sm text-grey-desc">No recent activity</div>
                            )}
                        </div>
                    </div>

                    {/* Low Stock Alert */}
                    <div className="bg-white-1 rounded-xl border border-white-3 p-6 flex flex-col gap-4 shadow-sm">
                        <div className="flex items-center gap-2 mb-2">
                            <CircleAlert className="w-5 h-5 text-state-red" />
                            <span className="font-semibold text-base text-state-red">Low Stock Alert</span>
                        </div>
                        <LowStockAlerts />
                    </div>
                </div>
            </div>
        </div>
    );
}