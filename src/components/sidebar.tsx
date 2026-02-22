'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useUser } from '@/context/Usercontext';

import {
  Package2,
  Monitor, 
  ChevronDown, 
  Layers2, 
  RefreshCw, 
  Truck,
  Ellipsis,
  Building2,
  StoreIcon,
  UserRound,
  UserRoundPen,
  FileText,
  BoxIcon,
  Undo2,
  Store,
} from 'lucide-react';

const menuItems = [
  {
    name: 'Inventory report',
    icon: Monitor,
    path: '/outlet/report',
  },
  {
    name: 'Manage Outlet',
    icon: StoreIcon,
    path: '/outlet',
  },
  {
    name: 'Manage User',
    icon: UserRoundPen,
    path: '/outlet/user',
  },
  {
    name: 'Manage Supplier',
    icon: Truck,
    path: '/outlet/supplier',
  },
  {
    name: 'Manage Stock List',
    icon: BoxIcon,
    path: '/outlet/stock-list',
  },
  {
    name: 'Purchase order',
    icon: FileText,
    path: '/outlet/purchase-order',
  },
  {
    name: 'Request Return',
    icon: Undo2,
    path: '/outlet/request-return',
  },

  
  
];

const roleMenuMapping: Record<string, Set<string>> = {
  'Owner': new Set([
    'Inventory report',
    'Manage Outlet',
    'Manage User',
    'Manage Stock List',
  ]),
  'Kepala Gudang': new Set([
    'Inventory report',
    'Purchase order',
    'Manage Stock List',
  ]),
  'Kepala Purchasing': new Set([
    'Inventory report',
    'Purchase order',
    'Manage Stock List',
    'Request Return',
  ]),
  'Staf Gudang': new Set([
    'Manage Stock List',
    'Purchase order',
    'Request Return',
  ]),
  'Staf Purchasing': new Set([
    'Manage Supplier',
    'Purchase order',
    'Manage Stock List',
  ]),
};

export default function Sidebar() {
  const pathname = usePathname();
  const { user, selectedOutletId } = useUser();
  const userRole = user?.role;
  
  const allowedMenuItems = userRole && roleMenuMapping[userRole] 
    ? roleMenuMapping[userRole] 
    : new Set<string>();

  const visibleMenuItems = menuItems.filter((item) => allowedMenuItems.has(item.name));

  const isActivePath = (itemPath: string) => {
    if (!itemPath) return false;
    if (itemPath === '/outlet') {
      return (
        pathname === '/outlet' ||
        (selectedOutletId !== null && pathname === `/outlet/${selectedOutletId}`)
      );
    }
    return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
  };
  

  const displayName = userRole !== 'Owner' && user?.outlet?.name 
    ? user?.outlet?.name 
    : 'Saleskuy Inventory';

  return (
    <aside className="fixed top-18 left-0 w-64 h-[calc(100vh-4rem)] bg-white-1 p-4 shadow-md">
        <div className="w-full flex flex-col gap-3 mb-5">
          <div className="inline-flex items-center gap-2">
            <Store className="w-6 h-6 text-grey-2" />
            <div className="font-semibold text-primary-blue">{displayName}</div>
          </div>
          <div className="h-px w-full bg-white-3" />
        </div>
      <nav>
        <ul>
          {visibleMenuItems.map((item, index) => {
            const isStockList = item.path === '/outlet/stock-list';
            const isPurchaseOrder = item.path === '/outlet/purchase-order';
            const itemLabel = isStockList && userRole !== 'Staf Gudang'
              ? 'View Stock List'
              : isPurchaseOrder && userRole === 'Staf Gudang'
                ? 'Stock In'
                : item.name;

            return (
            <li key={index} className="mb-2">
              <Link
                href={item.path || '#'}
                className={`w-full flex items-center justify-between p-3 rounded-lg transition-colors text-sm font-medium ${
                  isActivePath(item.path)
                    ? 'bg-gradient-to-br from-primary-orange to-orange-400 text-white-1'
                    : 'text-grey-3 hover:bg-white-3'
                }`}
              >
                <div className="flex items-center gap-4">
                  <item.icon className="h-5 w-5" />
                  <span>{itemLabel}</span>
                </div>
              </Link>
            </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}