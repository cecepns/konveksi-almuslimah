import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { FileSpreadsheet, Search, Printer, Loader2 } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest, extractErrorMessage } from '@/utils/request';
import { formatDate, formatRupiah, getStatusBadge, ORDER_STATUS_OPTIONS, toISODate } from '@/utils/formatters';
import { exportOrdersToExcel } from '@/utils/exportExcel';
import { useDebounce } from '@/hooks/useDebounce';
import SelectDropdown from '@/components/SelectDropdown';
import DatePickerInput from '@/components/DatePickerInput';
import Pagination from '@/components/Pagination';
import ReceiptModal from '@/components/ReceiptModal';
import { TableSkeleton, EmptyState } from '@/components/LoadingSkeleton';

export default function AdminReportsPage({ settings }) {
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({ totalOrders: 0, totalQuantity: 0, totalRevenue: 0 });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);

  const debouncedSearch = useDebounce(search, 350);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit,
        search: debouncedSearch,
        status,
        startDate: toISODate(startDate),
        endDate: toISODate(endDate),
      };
      const [listRes, sumRes] = await Promise.all([
        getRequest(API_ENDPOINTS.ORDERS.LIST, params),
        getRequest(API_ENDPOINTS.ORDERS.SUMMARY, {
          status,
          startDate: toISODate(startDate),
          endDate: toISODate(endDate),
        }),
      ]);
      setOrders(listRes.data || []);
      setPagination(listRes.pagination || { total: 0, totalPages: 1 });
      setSummary(sumRes.data || { totalOrders: 0, totalQuantity: 0, totalRevenue: 0 });
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal memuat laporan.'));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, status, startDate, endDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await getRequest(API_ENDPOINTS.ORDERS.LIST, {
        page: 1,
        limit: 100,
        search: debouncedSearch,
        status,
        startDate: toISODate(startDate),
        endDate: toISODate(endDate),
      });
      const dataToExport = res.data || [];
      if (dataToExport.length === 0) {
        toast.error('Tidak ada data pesanan untuk diexport.');
        return;
      }
      exportOrdersToExcel(dataToExport);
      toast.success('Laporan Excel (.xlsx) berhasil diunduh!');
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal mengexport laporan.'));
    } finally {
      setExporting(false);
    }
  };

  const statusOptions = [{ value: '', label: 'Semua Status' }, ...ORDER_STATUS_OPTIONS];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Laporan Pesanan & Export Excel</h2>
          <p className="text-sm text-slate-500">Filter berdasarkan tanggal, status, cetak struk thermal, dan unduh laporan Excel.</p>
        </div>
        <button
          type="button"
          onClick={handleExportExcel}
          disabled={exporting}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 disabled:opacity-60 transition shadow-sm"
        >
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
          Export ke Excel (.xlsx)
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Pesanan (Filter)</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{summary.totalOrders || 0}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Jumlah Seragam</p>
          <p className="text-2xl font-extrabold text-brand-700 mt-1">{summary.totalQuantity || 0} pcs</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Omzet</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{formatRupiah(summary.totalRevenue || 0)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari sekolah, pemesan, kode..."
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-brand-600"
          />
        </div>

        <SelectDropdown
          options={statusOptions}
          value={status}
          onChange={(opt) => {
            setStatus(opt ? opt.value : '');
            setPage(1);
          }}
          placeholder="Semua Status"
        />

        <DatePickerInput
          selected={startDate}
          onChange={(d) => {
            setStartDate(d);
            setPage(1);
          }}
          placeholder="Tanggal Mulai"
        />

        <DatePickerInput
          selected={endDate}
          onChange={(d) => {
            setEndDate(d);
            setPage(1);
          }}
          placeholder="Tanggal Selesai"
          minDate={startDate}
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
        {loading ? (
          <TableSkeleton rows={6} cols={7} />
        ) : orders.length === 0 ? (
          <EmptyState title="Data laporan kosong" description="Tidak ada pesanan pada rentang tanggal atau filter ini." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 rounded-l-xl">Kode & Tgl</th>
                  <th className="px-4 py-3">Sekolah</th>
                  <th className="px-4 py-3">Pemesan</th>
                  <th className="px-4 py-3">Bahan & Qty</th>
                  <th className="px-4 py-3">Total Harga</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 rounded-r-xl text-right">Struk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => {
                  const badge = getStatusBadge(order.status);
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-bold text-brand-800">{order.order_code}</p>
                        <p className="text-xs text-slate-500">{formatDate(order.order_date)}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{order.school_name}</td>
                      <td className="px-4 py-3 text-slate-600">{order.customer_name}</td>
                      <td className="px-4 py-3">
                        {order.material_type} ({order.quantity} pcs)
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {order.total_price ? formatRupiah(order.total_price) : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.color}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-brand-700 text-xs font-bold hover:bg-emerald-100 transition"
                        >
                          <Printer className="w-3.5 h-3.5" /> Struk
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          limit={limit}
          total={pagination.total}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
          onLimitChange={(val) => {
            setLimit(val);
            setPage(1);
          }}
        />
      </div>

      <ReceiptModal
        isOpen={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        order={receiptOrder}
        settings={settings}
      />
    </div>
  );
}
