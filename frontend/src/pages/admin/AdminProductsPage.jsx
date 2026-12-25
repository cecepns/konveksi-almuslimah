import React, { useEffect, useState, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { Plus, Search, Edit3, Trash2, ShoppingBag, Loader2, Eye, EyeOff, Upload } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest, uploadRequest, deleteRequest, extractErrorMessage } from '@/utils/request';
import { compressImageFile } from '@/utils/compressImage';
import { createAsyncMaterialLoader, createAsyncProductCategoryLoader } from '@/utils/asyncLoaders';
import { formatRupiah, getImageUrl, PRODUCT_CATEGORIES } from '@/utils/formatters';
import { useDebounce } from '@/hooks/useDebounce';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import SelectDropdown from '@/components/SelectDropdown';
import { confirmDeleteToast } from '@/components/ConfirmToast';
import { TableSkeleton, EmptyState } from '@/components/LoadingSkeleton';

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [categories, setCategories] = useState(PRODUCT_CATEGORIES);
  const loadCatalogMaterialOptions = useMemo(() => createAsyncMaterialLoader({ for_catalog: 1 }), []);
  const loadCategoryFilterOptions = useMemo(() => createAsyncProductCategoryLoader({ includeAll: true }), []);
  const loadCategoryModalOptions = useMemo(() => createAsyncProductCategoryLoader({ includeAll: false }), []);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const debouncedSearch = useDebounce(search, 350);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [form, setForm] = useState({
    name: '',
    category: 'Seragam Sekolah',
    material: '',
    description: '',
    price: '',
    show_price: true,
    is_active: true,
  });

  useEffect(() => {
    getRequest(API_ENDPOINTS.MATERIALS.LIST, { limit: 100, for_catalog: 1 })
      .then((res) => setMaterials((res.data || []).map((m) => ({ value: m.name, label: m.name }))))
      .catch(() => {});
    getRequest(API_ENDPOINTS.PRODUCT_CATEGORIES.LIST, { limit: 100 })
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setCategories(res.data.map((c) => ({ value: c.name, label: c.name })));
        }
      })
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getRequest(API_ENDPOINTS.PRODUCTS.LIST, {
        page,
        limit,
        search: debouncedSearch,
        category: categoryFilter,
      });
      setProducts(res.data || []);
      setPagination(res.pagination || { total: 0, totalPages: 1 });
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal memuat produk.'));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, categoryFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const openCreateModal = () => {
    setEditing(null);
    setImageFile(null);
    setImagePreview('');
    setForm({
      name: '',
      category: 'Seragam Sekolah',
      material: '',
      description: '',
      price: '',
      show_price: true,
      is_active: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (prod) => {
    setEditing(prod);
    setImageFile(null);
    setImagePreview(prod.image ? getImageUrl(prod.image) : '');
    setForm({
      name: prod.name || '',
      category: prod.category || 'Seragam Sekolah',
      material: prod.material || '',
      description: prod.description || '',
      price: prod.price ? String(prod.price) : '',
      show_price: Number(prod.show_price) === 1,
      is_active: Number(prod.is_active) === 1,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Nama produk wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('category', form.category);
      fd.append('material', form.material || '');
      fd.append('description', form.description || '');
      fd.append('price', form.price || '0');
      fd.append('show_price', form.show_price ? '1' : '0');
      fd.append('is_active', form.is_active ? '1' : '0');
      if (imageFile) fd.append('image', imageFile);

      if (editing) {
        await uploadRequest(API_ENDPOINTS.PRODUCTS.UPDATE(editing.id), fd, 'put');
        toast.success('Produk berhasil diperbarui!');
      } else {
        await uploadRequest(API_ENDPOINTS.PRODUCTS.CREATE, fd, 'post');
        toast.success('Produk baru berhasil ditambahkan!');
      }
      setModalOpen(false);
      fetchProducts();
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal menyimpan produk.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (prod) => {
    confirmDeleteToast({
      title: 'Hapus Produk',
      message: `Hapus produk "${prod.name}" dari katalog?`,
      onConfirm: async () => {
        try {
          await deleteRequest(API_ENDPOINTS.PRODUCTS.DELETE(prod.id));
          toast.success('Produk berhasil dihapus.');
          fetchProducts();
        } catch (error) {
          toast.error(extractErrorMessage(error, 'Gagal menghapus produk.'));
        }
      },
    });
  };

  const categoryFilterOptions = [{ value: '', label: 'Semua Kategori' }, ...categories];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Manajemen Produk Katalog</h2>
          <p className="text-sm text-slate-500">Kelola produk untuk pelanggan baru lengkap dengan deskripsi React Quill & opsi tampilkan harga.</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-bold hover:bg-brand-800 transition shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama produk atau bahan..."
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-brand-600"
          />
        </div>
        <SelectDropdown
          options={categoryFilterOptions}
          loadOptions={loadCategoryFilterOptions}
          defaultOptions={categoryFilterOptions}
          value={categoryFilter}
          onChange={(opt) => {
            setCategoryFilter(opt ? opt.value : '');
            setPage(1);
          }}
          placeholder="Filter Kategori"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : products.length === 0 ? (
          <EmptyState title="Belum ada produk" description="Tambahkan produk katalog pertama Anda." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 rounded-l-xl">Produk</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Bahan</th>
                  <th className="px-4 py-3">Harga & Visibilitas</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 rounded-r-xl text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((prod) => (
                  <tr key={prod.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {prod.image ? (
                          <img src={getImageUrl(prod.image)} alt={prod.name} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                            <ShoppingBag className="w-5 h-5" />
                          </div>
                        )}
                        <span className="font-bold text-slate-900">{prod.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{prod.category}</td>
                    <td className="px-4 py-3 text-slate-600">{prod.material || '-'}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{formatRupiah(prod.price)}</p>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                          Number(prod.show_price) === 1 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {Number(prod.show_price) === 1 ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        {Number(prod.show_price) === 1 ? 'Harga Ditampilkan' : 'Harga Disembunyikan'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          Number(prod.is_active) === 1
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {Number(prod.is_active) === 1 ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(prod)}
                        className="p-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(prod)}
                        className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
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
        title={editing ? 'Edit Produk Katalog' : 'Tambah Produk Katalog'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Produk / Bahan *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
              <SelectDropdown
                creatable
                options={categories}
                loadOptions={loadCategoryModalOptions}
                defaultOptions={categories}
                value={form.category}
                onChange={(opt) => setForm({ ...form, category: opt ? opt.value : 'Seragam Sekolah' })}
                onCreateOption={(inputValue) => {
                  const clean = inputValue.trim();
                  if (!clean) return;
                  setCategories((prev) =>
                    prev.some((c) => c.value.toLowerCase() === clean.toLowerCase())
                      ? prev
                      : [{ value: clean, label: clean }, ...prev]
                  );
                  setForm((prev) => ({ ...prev, category: clean }));
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Bahan</label>
              <SelectDropdown
                creatable
                options={materials}
                loadOptions={loadCatalogMaterialOptions}
                defaultOptions={materials.length > 0 ? materials : true}
                value={form.material}
                onChange={(opt) => setForm({ ...form, material: opt ? opt.value : '' })}
                onCreateOption={(inputValue) => {
                  const clean = inputValue.trim();
                  if (!clean) return;
                  setMaterials((prev) =>
                    prev.some((m) => m.value.toLowerCase() === clean.toLowerCase())
                      ? prev
                      : [{ value: clean, label: clean }, ...prev]
                  );
                  setForm((prev) => ({ ...prev, material: clean }));
                }}
                placeholder="Ketik untuk cari atau pilih bahan..."
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Harga (Rp)</label>
              <input
                type="number"
                min="0"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 py-1">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.show_price}
                onChange={(e) => setForm({ ...form, show_price: e.target.checked })}
                className="w-4 h-4 accent-brand-700 rounded"
              />
              Munculkan Harga di Katalog & Detail Page
            </label>

            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="w-4 h-4 accent-brand-700 rounded"
              />
              Produk Aktif
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Foto Produk</label>
            <div className="flex items-center gap-4">
              {imagePreview && (
                <img src={imagePreview} alt="Preview" className="w-20 h-20 rounded-xl object-cover border border-slate-200" />
              )}
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-brand-400 bg-brand-50/50 text-brand-800 text-xs font-semibold cursor-pointer hover:bg-brand-50">
                <Upload className="w-4 h-4" /> Pilih Foto Produk
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const rawFile = e.target.files?.[0];
                    if (rawFile) {
                      const compressed = await compressImageFile(rawFile);
                      setImageFile(compressed);
                      setImagePreview(URL.createObjectURL(compressed));
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi Produk (Rich Text Editor)</label>
            <ReactQuill
              theme="snow"
              value={form.description}
              onChange={(val) => setForm({ ...form, description: val })}
              placeholder="Tulis detail bahan, keunggulan jahitan, ukuran yang tersedia..."
            />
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
              Simpan Produk
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
