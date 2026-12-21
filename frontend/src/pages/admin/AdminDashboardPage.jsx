import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, ShoppingBag, Image as ImageIcon, Wallet, Clock, ArrowRight } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest } from '@/utils/request';
import { formatDate, formatRupiah, getStatusBadge } from '@/utils/formatters';
import { TableSkeleton } from '@/components/LoadingSkeleton';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      try {
        const [sumRes, ordRes] = await Promise.all([
          getRequest(API_ENDPOINTS.ORDERS.SUMMARY),
          getRequest(API_ENDPOINTS.ORDERS.LIST, { page: 1, limit: 5 }),
        ]);
        setSummary(sumRes.data);
        setRecentOrders(ordRes.data || []);
      } catch {
        // handled silently
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const cards = [
    {
      label: 'Total Pesanan',
      value: summary?.totalOrders ?? 0,
      icon: ClipboardList,
      bg: 'bg-brand-50 text-brand-700',
    },
    {
      label: 'Menunggu Harga / Konfirmasi',
      value: summary?.pendingOrders ?? 0,
      icon: Clock,
      bg: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Total Omzet Tercatat',
      value: formatRupiah(summary?.totalRevenue ?? 0),
      icon: Wallet,
      bg: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Produk & Banner Aktif',
      value: `${summary?.totalProducts ?? 0} Produk / ${summary?.totalBanners ?? 0} Banner`,
      icon: ShoppingBag,
      bg: 'bg-blue-50 text-blue-700',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Dashboard Ringkasan</h2>
          <p className="text-sm text-slate-500">Pantau pesanan pelanggan tetap, katalog produk, dan laporan omzet.</p>
        </div>
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 transition"
        >
          Kelola Pesanan <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
              <div className={`p-3 rounded-xl ${card.bg}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 truncate">{card.label}</p>
                <p className="text-lg font-extrabold text-slate-900 mt-0.5 truncate">{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900">Pesanan Terbaru</h3>
          <Link to="/admin/orders" className="text-xs font-bold text-brand-700 hover:underline">
            Lihat Semua
          </Link>
        </div>

        {loading ? (
          <TableSkeleton rows={4} cols={5} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 rounded-l-xl">Kode</th>
                  <th className="px-4 py-3">Sekolah / Pemesan</th>
                  <th className="px-4 py-3">Bahan & Qty</th>
                  <th className="px-4 py-3">Total Harga</th>
                  <th className="px-4 py-3 rounded-r-xl">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => {
                  const badge = getStatusBadge(order.status);
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-brand-800 whitespace-nowrap">
                        {order.order_code}
                        <div className="text-[11px] font-normal text-slate-400">{formatDate(order.order_date)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{order.school_name}</p>
                        <p className="text-xs text-slate-500">{order.customer_name}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-slate-700">{order.material_type}</p>
                        <p className="text-xs text-slate-500">{order.quantity} pcs</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        {order.total_price ? formatRupiah(order.total_price) : <span className="text-amber-600 text-xs">Belum diisi</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.color}`}>
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
