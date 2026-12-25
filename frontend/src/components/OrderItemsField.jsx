import React, { useMemo } from 'react';
import { Plus, Trash2, Lock } from 'lucide-react';
import SelectDropdown from './SelectDropdown';
import { UNIFORM_TYPE_OPTIONS, formatRupiah } from '@/utils/formatters';
import { createAsyncMaterialLoader, createAsyncUniformTypeLoader } from '@/utils/asyncLoaders';

export const createEmptyOrderItem = () => ({
  id: `${Date.now()}-${Math.random()}`,
  uniform_type: 'Seragam Sekolah',
  materials: [],
  quantity: 1,
  unit_price: '',
});

export default function OrderItemsField({
  items = [],
  onChange,
  materials = [],
  uniformTypes = UNIFORM_TYPE_OPTIONS,
  onCreateMaterial,
  onCreateUniformType,
  isAdmin = false,
}) {
  const loadMaterialOptions = useMemo(() => createAsyncMaterialLoader({ for_order: 1 }), []);
  const loadUniformTypeOptions = useMemo(() => createAsyncUniformTypeLoader(), []);

  const updateItem = (index, patch) => {
    const updated = items.map((item, idx) => (idx === index ? { ...item, ...patch } : item));
    onChange(updated);
  };

  const addItem = () => {
    onChange([...items, createEmptyOrderItem()]);
  };

  const removeItem = (index) => {
    if (items.length <= 1) return;
    onChange(items.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <label className="block text-sm font-bold text-slate-800">
            Daftar Seragam yang Dipesan <span className="text-rose-500">*</span>
          </label>
          <p className="text-xs text-slate-500">
            Bisa memesan lebih dari 1 jenis seragam, dan setiap seragam bisa memilih lebih dari 1 jenis bahan.
          </p>
        </div>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-50 text-brand-800 border border-brand-200 text-xs font-bold hover:bg-brand-100 transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Seragam
        </button>
      </div>

      <div className="space-y-3">
        {items.map((item, index) => {
          const qty = Number(item.quantity || 0);
          const unitPrice = item.unit_price !== '' && item.unit_price !== null ? Number(item.unit_price) : null;
          const subtotal = unitPrice !== null && qty > 0 ? unitPrice * qty : null;

          return (
            <div
              key={item.id || index}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 relative"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-brand-800">
                  Seragam #{index + 1}
                </span>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Hapus
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Seragam *</label>
                  <SelectDropdown
                    creatable
                    options={uniformTypes.length > 0 ? uniformTypes : UNIFORM_TYPE_OPTIONS}
                    loadOptions={loadUniformTypeOptions}
                    defaultOptions={uniformTypes.length > 0 ? uniformTypes : true}
                    value={item.uniform_type}
                    onChange={(opt) => updateItem(index, { uniform_type: opt ? opt.value : '' })}
                    onCreateOption={(inputValue) => {
                      const clean = inputValue.trim();
                      if (!clean) return;
                      if (onCreateUniformType) onCreateUniformType(clean);
                      updateItem(index, { uniform_type: clean });
                    }}
                    placeholder="Cari atau pilih jenis seragam..."
                  />
                </div>

                <div className="md:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Bahan (Bisa pilih lebih dari 1) *
                  </label>
                  <SelectDropdown
                    isMulti
                    creatable
                    options={materials}
                    loadOptions={loadMaterialOptions}
                    defaultOptions={materials.length > 0 ? materials : true}
                    value={item.materials}
                    onChange={(opts) =>
                      updateItem(index, {
                        materials: Array.isArray(opts) ? opts.map((o) => o.value) : [],
                      })
                    }
                    onCreateOption={(inputValue) => {
                      const clean = inputValue.trim();
                      if (!clean) return;
                      if (onCreateMaterial) onCreateMaterial(clean);
                      if (!item.materials.some((m) => m.toLowerCase() === clean.toLowerCase())) {
                        updateItem(index, { materials: [...item.materials, clean] });
                      }
                    }}
                    placeholder="Ketik untuk cari atau pilih bahan..."
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah (Pcs) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={item.quantity}
                    onChange={(e) => updateItem(index, { quantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-brand-600"
                  />
                </div>
              </div>

              {isAdmin ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-brand-800 mb-1">
                      Harga Satuan (Rp) — Diisi Admin
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={item.unit_price}
                      onChange={(e) => updateItem(index, { unit_price: e.target.value })}
                      placeholder="Contoh: 125000"
                      className="w-full px-3.5 py-2 text-sm border border-brand-300 bg-white rounded-xl focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <div className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm flex items-center justify-between">
                      <span className="text-xs text-slate-500">Subtotal Item:</span>
                      <span className="font-bold text-brand-800">
                        {subtotal !== null ? formatRupiah(subtotal) : 'Belum diisi'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-500">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Harga satuan untuk item ini akan diisi oleh Admin Konveksi</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
