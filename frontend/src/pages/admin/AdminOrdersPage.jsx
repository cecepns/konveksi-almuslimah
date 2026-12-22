import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Printer,
  Image as ImageIcon,
  Loader2,
  X,
  Eye,
} from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest, uploadRequest, deleteRequest, extractErrorMessage } from '@/utils/request';
import {
  formatDate,
  formatRupiah,
  getImageUrl,
  getStatusBadge,
  ORDER_STATUS_OPTIONS,
  UNIFORM_TYPE_OPTIONS,
  toISODate,
} from '@/utils/formatters';
import { useDebounce } from '@/hooks/useDebounce';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import SelectDropdown from '@/components/SelectDropdown';
import DatePickerInput from '@/components/DatePickerInput';
import ReceiptModal from '@/components/ReceiptModal';
import OrderDetailModal from '@/components/OrderDetailModal';
import OrderItemsField, { createEmptyOrderItem } from '@/components/OrderItemsField';
import UniformImageUploader from '@/components/UniformImageUploader';
import { confirmDeleteToast } from '@/components/ConfirmToast';
import { TableSkeleton, EmptyState } from '@/components/LoadingSkeleton';

export default function AdminOrdersPage({ settings }) {
  const [orders, setOrders] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [uniformTypes, setUniformTypes] = useState(UNIFORM_TYPE_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const debouncedSearch = useDebounce(search, 350);

  // Modal Create / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [saving, setSaving] = useState(false);
  const [newImages, setNewImages] = useState([]);
  const [deletedImageIds, setDeletedImageIds] = useState([]);

  // Thermal Receipt & Detail Modal
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [detailOrder, setDetailOrder] = useState(null);
  const [items, setItems] = useState([createEmptyOrderItem()]);

  const [form, setForm] = useState({
    school_name: '',
    customer_name: '',
    total_price: '',
    phone: '',
    address: '',
    notes: '',
    status: 'pending',
    order_date: new Date(),
  });

  useEffect(() => {
    getRequest(API_ENDPOINTS.MATERIALS.LIST, { limit: 100, for_order: 1 })
      .then((res) => setMaterials((res.data || []).map((m) => ({ value: m.name, label: m.name }))))
      .catch(() => {});
    getRequest(API_ENDPOINTS.UNIFORM_TYPES.LIST, { limit: 100 })
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setUniformTypes(res.data.map((u) => ({ value: u.name, label: u.name })));
        }
      })
      .catch(() => {});
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getRequest(API_ENDPOINTS.ORDERS.LIST, {
        page,
        limit,
        search: debouncedSearch,
        status: statusFilter,
        startDate: toISODate(startDate),
        endDate: toISODate(endDate),
      });
      setOrders(res.data || []);
      setPagination(res.pagination || { total: 0, totalPages: 1 });
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal memuat pesanan.'));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, startDate, endDate]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const openCreateModal = () => {
    setEditingOrder(null);
    newImages.forEach((img) => img.preview && URL.revokeObjectURL(img.preview));
    setNewImages([]);
    setDeletedImageIds([]);
    setItems([createEmptyOrderItem()]);
    setForm({
      school_name: '',
      customer_name: '',
      total_price: '',
      phone: '',
      address: '',
      notes: '',
      status: 'confirmed',
      order_date: new Date(),
    });
    setModalOpen(true);
  };

  const openEditModal = (order) => {
    setEditingOrder(order);
    newImages.forEach((img) => img.preview && URL.revokeObjectURL(img.preview));
    setNewImages([]);
    setDeletedImageIds([]);
    const existingItems =
      order.items && order.items.length > 0
        ? order.items.map((it) => ({
            id: it.id || `${Date.now()}-${Math.random()}`,
            uniform_type: it.uniform_type || 'Seragam',
            materials: Array.isArray(it.materials) ? it.materials : [],
            quantity: it.quantity || 1,
            unit_price: it.unit_price !== null && it.unit_price !== undefined ? String(it.unit_price) : '',
          }))
        : [
            {
              id: `${Date.now()}`,
              uniform_type: 'Seragam',
              materials: order.material_type ? [order.material_type] : [],
              quantity: order.quantity || 1,
              unit_price: order.unit_price !== null && order.unit_price !== undefined ? String(order.unit_price) : '',
            },
          ];
    setItems(existingItems);
    setForm({
      school_name: order.school_name || '',
      customer_name: order.customer_name || '',
      total_price: order.total_price !== null ? String(order.total_price) : '',
      phone: order.phone || '',
      address: order.address || '',
      notes: order.notes || '',
      status: order.status || 'pending',
      order_date: order.order_date ? new Date(order.order_date) : new Date(),
    });
    setModalOpen(true);
  };

  const handleItemsChange = (updatedItems) => {
    setItems(updatedItems);
    const hasPrice = updatedItems.some((it) => it.unit_price !== '' && it.unit_price !== null);
    if (hasPrice) {
      const sum = updatedItems.reduce(
        (acc, it) => acc + (it.unit_price !== '' ? Number(it.unit_price || 0) * Number(it.quantity || 0) : 0),
        0
      );
      setForm((prev) => ({ ...prev, total_price: String(sum) }));
    }
  };

  const handleAddMaterialOption = (newName) => {
    const newOption = { value: newName, label: newName };
    setMaterials((prev) =>
      prev.some((m) => m.value.toLowerCase() === newName.toLowerCase()) ? prev : [newOption, ...prev]
    );
  };

  const handleAddUniformTypeOption = (newName) => {
    const newOption = { value: newName, label: newName };
    setUniformTypes((prev) =>
      prev.some((u) => u.value.toLowerCase() === newName.toLowerCase()) ? prev : [newOption, ...prev]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.school_name || !form.customer_name || !form.phone || !form.address) {
      toast.error('Mohon lengkapi nama sekolah, pemesan, nomor HP, dan alamat.');
      return;
    }

    const invalidItem = items.find(
      (it) => !it.uniform_type || !Array.isArray(it.materials) || it.materials.length === 0 || Number(it.quantity) < 1
    );
    if (invalidItem) {
      toast.error('Setiap item seragam wajib memiliki jenis seragam, minimal 1 bahan, dan jumlah minimal 1.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('school_name', form.school_name);
      fd.append('customer_name', form.customer_name);
      fd.append('items', JSON.stringify(items));
      fd.append('total_price', form.total_price);
      fd.append('phone', form.phone);
      fd.append('address', form.address);
      fd.append('notes', form.notes || '');
      fd.append('status', form.status);
      fd.append('order_date', toISODate(form.order_date));
      if (deletedImageIds.length > 0) {
        fd.append('deletedImageIds', JSON.stringify(deletedImageIds));
      }
      newImages.forEach((img) => fd.append('images', img.file || img));

      if (editingOrder) {
        await uploadRequest(API_ENDPOINTS.ORDERS.UPDATE(editingOrder.id), fd, 'put');
        toast.success('Pesanan & harga berhasil diperbarui!');
      } else {
        await uploadRequest(API_ENDPOINTS.ORDERS.CREATE, fd, 'post');
        toast.success('Pesanan baru berhasil ditambahkan!');
      }

      setModalOpen(false);
      fetchOrders();
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal menyimpan pesanan.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (order) => {
    confirmDeleteToast({
      title: 'Hapus Pesanan',
      message: `Hapus pesanan ${order.order_code} (${order.school_name})?`,
      onConfirm: async () => {
        try {
          await deleteRequest(API_ENDPOINTS.ORDERS.DELETE(order.id));
          toast.success('Pesanan berhasil dihapus.');
          fetchOrders();
        } catch (error) {
          toast.error(extractErrorMessage(error, 'Gagal menghapus pesanan.'));
        }
      },
    });
  };

  const statusFilterOptions = [{ value: '', label: 'Semua Status' }, ...ORDER_STATUS_OPTIONS];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Daftar Pesanan Pelanggan</h2>
          <p className="text-sm text-slate-500">Kelola pesanan pelanggan tetap, isi harga satuan/total, dan cetak struk thermal.</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-bold hover:bg-brand-800 transition shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Pesanan
        </button>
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
            placeholder="Cari kode, sekolah, pemesan..."
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          />
        </div>

        <SelectDropdown
          options={statusFilterOptions}
          value={statusFilter}
          onChange={(opt) => {
            setStatusFilter(opt ? opt.value : '');
            setPage(1);
          }}
          placeholder="Filter Status"
        />

        <DatePickerInput
          selected={startDate}
          onChange={(date) => {
            setStartDate(date);
            setPage(1);
          }}
          placeholder="Dari Tanggal"
        />

        <DatePickerInput
          selected={endDate}
          onChange={(date) => {
            setEndDate(date);
            setPage(1);
          }}
          placeholder="Sampai Tanggal"
          minDate={startDate}
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
        {loading ? (
          <TableSkeleton rows={6} cols={7} />
        ) : orders.length === 0 ? (
          <EmptyState title="Belum ada pesanan" description="Belum ada pesanan yang sesuai dengan filter saat ini." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 rounded-l-xl">Kode & Tanggal</th>
                  <th className="px-4 py-3">Sekolah & Pemesan</th>
                  <th className="px-4 py-3">Foto</th>
                  <th className="px-4 py-3">Bahan & Qty</th>
                  <th className="px-4 py-3">Harga</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 rounded-r-xl text-right">Aksi</th>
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
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{order.school_name}</p>
                        <p className="text-xs text-slate-500">
                          {order.customer_name} • {order.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {order.images && order.images.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setDetailOrder(order)}
                            className="flex items-center -space-x-2 hover:opacity-90 transition"
                            title="Klik untuk lihat semua foto & detail"
                          >
                            {order.images.slice(0, 3).map((img) => (
                              <img
                                key={img.id}
                                src={getImageUrl(img.image_path)}
                                alt="Seragam"
                                className="w-9 h-9 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
                              />
                            ))}
                            {order.images.length > 3 && (
                              <span className="w-9 h-9 rounded-full bg-brand-700 text-white border-2 border-white text-xs font-extrabold flex items-center justify-center shadow-sm shrink-0">
                                +{order.images.length - 3}
                              </span>
                            )}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                            <ImageIcon className="w-3.5 h-3.5" /> 0
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {order.items && order.items.length > 0 ? (
                          <div className="space-y-1">
                            {order.items.map((it, idx) => (
                              <div key={idx} className="text-xs">
                                <span className="font-semibold text-slate-800">{it.uniform_type}</span>{' '}
                                <span className="text-slate-500">({(it.materials || []).join(', ')})</span>{' '}
                                <span className="font-bold text-brand-700">× {it.quantity}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <>
                            <p className="font-medium text-slate-800">{order.material_type}</p>
                            <p className="text-xs text-slate-500">{order.quantity} pcs</p>
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-bold text-slate-900">
                          {order.total_price ? formatRupiah(order.total_price) : <span className="text-amber-600 text-xs">Isi Harga</span>}
                        </p>
                        {order.unit_price && (
                          <p className="text-[11px] text-slate-500">@ {formatRupiah(order.unit_price)}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.color}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailOrder(order)}
                          className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                          title="Lihat Detail Pesanan & Foto"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(order)}
                          className="p-2 rounded-lg bg-emerald-50 text-brand-700 hover:bg-emerald-100 transition"
                          title="Cetak Struk Thermal"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(order)}
                          className="p-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
                          title="Edit & Isi Harga"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(order)}
                          className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                          title="Hapus Pesanan"
                        >
                          <Trash2 className="w-4 h-4" />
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
          onLimitChange={(newLimit) => {
            setLimit(newLimit);
            setPage(1);
          }}
        />
      </div>

      {/* Modal Create / Edit Order */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingOrder ? `Edit Pesanan ${editingOrder.order_code}` : 'Tambah Pesanan Baru'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Sekolah *</label>
              <input
                type="text"
                required
                value={form.school_name}
                onChange={(e) => setForm({ ...form, school_name: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Pemesan *</label>
              <input
                type="text"
                required
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-brand-800 mb-1">Total Harga Barang (Rp) — Otomatis / Edit Admin</label>
              <input
                type="number"
                min="0"
                value={form.total_price}
                onChange={(e) => setForm({ ...form, total_price: e.target.value })}
                placeholder="Otomatis dari subtotal item"
                className="w-full px-3.5 py-2 text-sm border border-brand-300 bg-brand-50/30 rounded-xl focus:border-brand-600 focus:outline-none font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Status Pesanan</label>
              <SelectDropdown
                options={ORDER_STATUS_OPTIONS}
                value={form.status}
                onChange={(opt) => setForm({ ...form, status: opt ? opt.value : 'pending' })}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Pesanan</label>
              <DatePickerInput
                selected={form.order_date}
                onChange={(d) => setForm({ ...form, order_date: d || new Date() })}
                isClearable={false}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nomor HP *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Catatan</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Alamat *</label>
            <textarea
              rows={2}
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
            />
          </div>

          <OrderItemsField
            items={items}
            onChange={handleItemsChange}
            materials={materials}
            uniformTypes={uniformTypes}
            onCreateMaterial={handleAddMaterialOption}
            onCreateUniformType={handleAddUniformTypeOption}
            isAdmin={true}
          />

          {/* Existing & New Images */}
          <div className="space-y-3">
            {editingOrder?.images?.length > 0 && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Foto Seragam Tersimpan</label>
                <div className="flex flex-wrap gap-2">
                  {editingOrder.images
                    .filter((img) => !deletedImageIds.includes(img.id))
                    .map((img) => (
                      <div key={img.id} className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200">
                        <img src={getImageUrl(img.image_path)} alt="Seragam" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setDeletedImageIds((prev) => [...prev, img.id])}
                          className="absolute top-1 right-1 p-0.5 rounded-full bg-rose-600 text-white"
                          title="Hapus foto tersimpan"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <UniformImageUploader images={newImages} onChange={setNewImages} maxFiles={10} />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-700 text-white text-sm font-bold hover:bg-brand-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan Perubahan
            </button>
          </div>
        </form>
      </Modal>

      <ReceiptModal
        isOpen={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        order={receiptOrder}
        settings={settings}
      />

      <OrderDetailModal
        isOpen={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
        order={detailOrder}
        onPrint={(ord) => setReceiptOrder(ord)}
        onEdit={(ord) => openEditModal(ord)}
      />
    </div>
  );
}
