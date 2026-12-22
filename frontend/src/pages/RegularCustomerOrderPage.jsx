import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, Loader2, ClipboardList, Lock } from 'lucide-react';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest, uploadRequest, extractErrorMessage } from '@/utils/request';
import { buildWhatsAppUrl, UNIFORM_TYPE_OPTIONS } from '@/utils/formatters';
import OrderItemsField, { createEmptyOrderItem } from '@/components/OrderItemsField';
import UniformImageUploader from '@/components/UniformImageUploader';

export default function RegularCustomerOrderPage({ settings }) {
  const [materials, setMaterials] = useState([]);
  const [uniformTypes, setUniformTypes] = useState(UNIFORM_TYPE_OPTIONS);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [images, setImages] = useState([]); // { id, file, preview }
  const [items, setItems] = useState([createEmptyOrderItem()]);

  const [form, setForm] = useState({
    school_name: '',
    customer_name: '',
    phone: '',
    address: '',
    notes: '',
  });

  useEffect(() => {
    const fetchMaterials = async () => {
      try {
        const res = await getRequest(API_ENDPOINTS.MATERIALS.LIST, { limit: 100, for_order: 1 });
        setMaterials((res.data || []).map((m) => ({ value: m.name, label: m.name })));
      } catch {
        setMaterials([
          { value: 'American Drill', label: 'American Drill' },
          { value: 'Japan Drill', label: 'Japan Drill' },
          { value: 'Nagata Drill', label: 'Nagata Drill' },
          { value: 'Oxford', label: 'Oxford' },
          { value: 'Katun Combed 24s', label: 'Katun Combed 24s' },
        ]);
      }
    };
    fetchMaterials();
    getRequest(API_ENDPOINTS.UNIFORM_TYPES.LIST, { limit: 100 })
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setUniformTypes(res.data.map((u) => ({ value: u.name, label: u.name })));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.preview));
    };
    getRequest(API_ENDPOINTS.UNIFORM_TYPES.LIST, { limit: 100 })
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setUniformTypes(res.data.map((u) => ({ value: u.name, label: u.name })));
        }
      })
      .catch(() => {});
  }, []);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.school_name.trim() || !form.customer_name.trim() || !form.phone.trim() || !form.address.trim()) {
      toast.error('Nama sekolah, nama pemesan, nomor HP, dan alamat wajib diisi.');
      return;
    }

    const invalidItem = items.find(
      (it) => !it.uniform_type || !Array.isArray(it.materials) || it.materials.length === 0 || Number(it.quantity) < 1
    );
    if (invalidItem) {
      toast.error('Setiap item seragam wajib memiliki jenis seragam, minimal 1 jenis bahan, dan jumlah minimal 1 pcs.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('school_name', form.school_name.trim());
      fd.append('customer_name', form.customer_name.trim());
      fd.append('items', JSON.stringify(items));
      fd.append('phone', form.phone.trim());
      fd.append('address', form.address.trim());
      if (form.notes.trim()) fd.append('notes', form.notes.trim());
      images.forEach((img) => fd.append('images', img.file));

      const res = await uploadRequest(API_ENDPOINTS.ORDERS.CREATE, fd, 'post');
      toast.success(res.message || 'Pesanan berhasil dikirim!');
      setCreatedOrder(res.data);
      images.forEach((img) => URL.revokeObjectURL(img.preview));
      setImages([]);
      setItems([createEmptyOrderItem()]);
      setForm({
        school_name: '',
        customer_name: '',
        phone: '',
        address: '',
        notes: '',
      });
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal mengirim pesanan.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    const itemsSummary =
      createdOrder.items && createdOrder.items.length > 0
        ? createdOrder.items
            .map((it) => `- ${it.uniform_type} (${(it.materials || []).join(', ')}) x ${it.quantity} pcs`)
            .join('\n')
        : `- ${createdOrder.material_type} x ${createdOrder.quantity} pcs`;

    const waText = `Halo Admin Konveksi Almuslimah, saya baru saja mengirim pesanan Pelanggan Tetap:\nKode Order: *${createdOrder.order_code}*\nSekolah: ${createdOrder.school_name}\nPemesan: ${createdOrder.customer_name}\nRincian Pesanan:\n${itemsSummary}\nMohon konfirmasi harga satuan & totalnya. Terima kasih.`;

    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl border border-emerald-200 shadow-xl p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-brand-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900">Pesanan Berhasil Diterima!</h2>
          <p className="text-sm text-slate-600">
            Data pesanan Anda telah tersimpan. Admin Konveksi Almuslimah akan segera memeriksa foto seragam dan mengisi harga satuan serta total biaya.
          </p>

          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-left text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Kode Pesanan</span>
              <span className="font-extrabold text-brand-700">{createdOrder.order_code}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Nama Sekolah</span>
              <span className="font-semibold text-slate-800">{createdOrder.school_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pemesan</span>
              <span className="font-semibold text-slate-800">{createdOrder.customer_name}</span>
            </div>
            <div className="pt-1 border-t border-slate-200 space-y-1">
              <span className="text-slate-500 text-xs font-semibold">Rincian Seragam ({createdOrder.quantity} pcs total):</span>
              {(createdOrder.items || []).map((it, idx) => (
                <div key={idx} className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {it.uniform_type} ({(it.materials || []).join(', ')})
                  </span>
                  <span className="text-slate-700">{it.quantity} pcs</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <a
              href={buildWhatsAppUrl(settings?.whatsapp, waText)}
              target="_blank"
              rel="noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-700 text-white font-bold text-sm hover:bg-brand-800 transition"
            >
              <WhatsAppIcon className="w-4 h-4" />
              Konfirmasi via WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setCreatedOrder(null)}
              className="px-5 py-3 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition"
            >
              Buat Pesanan Lain
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-8 text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-800 text-xs font-bold border border-brand-200">
          <ClipboardList className="w-3.5 h-3.5" /> Form Khusus Pelanggan Tetap
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Form Pemesanan Seragam</h1>
        <p className="text-sm text-slate-600 max-w-xl mx-auto">
          Lengkapi detail pesanan seragam sekolah/instansi Anda dan unggah contoh foto seragam (bisa lebih dari 1 foto).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Nama Sekolah / Instansi <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={form.school_name}
              onChange={(e) => setForm({ ...form, school_name: e.target.value })}
              placeholder="Contoh: SDN 1 Aik Darek"
              className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Nama Pelanggan / Pemesan <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={form.customer_name}
              onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
              placeholder="Contoh: Bpk. Ahmad Fauzi"
              className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Nomor HP / WhatsApp <span className="text-rose-500">*</span>
            </label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Contoh: 081917223344"
              className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Catatan Tambahan (Opsional)
            </label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Ukuran, bordir logo, warna, dll."
              className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>
        </div>

        <OrderItemsField
          items={items}
          onChange={setItems}
          materials={materials}
          uniformTypes={uniformTypes}
          onCreateMaterial={handleAddMaterialOption}
          onCreateUniformType={handleAddUniformTypeOption}
          isAdmin={false}
        />

        <div className="flex items-center gap-2 px-4 py-3 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-600">
          <Lock className="w-4 h-4 shrink-0" />
          <span>Total Harga Barang keseluruhan akan dihitung & diisi oleh Admin Konveksi setelah pengecekan.</span>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Alamat Lengkap Pengiriman <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={3}
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Masukkan alamat lengkap sekolah atau rumah pemesan..."
            className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          />
        </div>

        {/* Multi-image upload with preview, rotate (edit), replace, and delete */}
        <UniformImageUploader images={images} onChange={setImages} maxFiles={10} />

        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-brand-700 text-white font-bold text-sm hover:bg-brand-800 disabled:opacity-60 transition shadow-lg"
          >
            {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
            {submitting ? 'Mengirim Pesanan...' : 'Kirim Pesanan Sekarang'}
          </button>
        </div>
      </form>
    </div>
  );
}
