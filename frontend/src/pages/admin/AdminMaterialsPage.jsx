import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Edit3, Trash2, Loader2 } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest, postRequest, putRequest, deleteRequest, extractErrorMessage } from '@/utils/request';
import { useDebounce } from '@/hooks/useDebounce';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { confirmDeleteToast } from '@/components/ConfirmToast';
import { TableSkeleton, EmptyState } from '@/components/LoadingSkeleton';

export default function AdminMaterialsPage() {
  const adminMode = localStorage.getItem('ka_admin_mode') || 'orders';
  const isCatalogMode = adminMode === 'catalog';

  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    for_catalog: true,
    for_order: !isCatalogMode,
  });

  const fetchMaterials = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getRequest(API_ENDPOINTS.MATERIALS.LIST, {
        page,
        limit,
        search: debouncedSearch,
        ...(isCatalogMode ? { for_catalog: 1 } : {}),
      });
      setMaterials(res.data || []);
      setPagination(res.pagination || { total: 0, totalPages: 1 });
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal memuat jenis bahan.'));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch]);

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Nama bahan wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await putRequest(API_ENDPOINTS.MATERIALS.UPDATE(editing.id), form);
        toast.success('Jenis bahan diperbarui!');
      } else {
        await postRequest(API_ENDPOINTS.MATERIALS.CREATE, form);
        toast.success('Jenis bahan ditambahkan!');
      }
      setModalOpen(false);
      fetchMaterials();
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal menyimpan jenis bahan.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item) => {
    confirmDeleteToast({
      title: 'Hapus Jenis Bahan',
      message: `Hapus bahan "${item.name}"?`,
      onConfirm: async () => {
        try {
          await deleteRequest(API_ENDPOINTS.MATERIALS.DELETE(item.id));
          toast.success('Jenis bahan dihapus.');
          fetchMaterials();
        } catch (error) {
          toast.error(extractErrorMessage(error, 'Gagal menghapus bahan.'));
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Master Jenis Bahan</h2>
          <p className="text-sm text-slate-500">Daftar jenis bahan yang tampil di dropdown form pemesanan & produk.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm({ name: '', description: '', for_catalog: true, for_order: !isCatalogMode });
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-bold hover:bg-brand-800 transition"
        >
          <Plus className="w-4 h-4" />
          Tambah Bahan
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama bahan..."
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-brand-600"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
        {loading ? (
          <TableSkeleton rows={5} cols={3} />
        ) : materials.length === 0 ? (
          <EmptyState title="Belum ada data bahan" description="Tambahkan jenis bahan kain konveksi Anda." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 rounded-l-xl">Nama Bahan</th>
                  <th className="px-4 py-3">Keterangan</th>
                  <th className="px-4 py-3">Target Tampil</th>
                  <th className="px-4 py-3 rounded-r-xl text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {materials.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-slate-900">{m.name}</td>
                    <td className="px-4 py-3 text-slate-600">{m.description || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {Number(m.for_catalog) === 1 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            Catalog Produk
                          </span>
                        )}
                        {Number(m.for_order) === 1 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-brand-800 border border-emerald-200">
                            Pelanggan Tetap
                          </span>
                        )}
                        {Number(m.for_catalog) !== 1 && Number(m.for_order) !== 1 && (
                          <span className="text-xs text-slate-400">Disembunyikan</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(m);
                          setForm({
                            name: m.name,
                            description: m.description || '',
                            for_catalog: Number(m.for_catalog) === 1,
                            for_order: Number(m.for_order) === 1,
                          });
                          setModalOpen(true);
                        }}
                        className="p-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(m)}
                        className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Jenis Bahan' : 'Tambah Jenis Bahan'}
        size="sm"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nama Bahan *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi Singkat</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-bold text-slate-700">Tampilkan Jenis Bahan di:</label>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.for_catalog}
                onChange={(e) => setForm({ ...form, for_catalog: e.target.checked })}
                className="w-4 h-4 accent-brand-700 rounded"
              />
              Catalog Produk (Pelanggan Baru)
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.for_order}
                onChange={(e) => setForm({ ...form, for_order: e.target.checked })}
                className="w-4 h-4 accent-brand-700 rounded"
              />
              Form Pesanan (Pelanggan Tetap & Admin)
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-700 text-white text-sm font-bold"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
