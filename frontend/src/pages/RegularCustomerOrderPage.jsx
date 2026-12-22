import React, { useEffect, useState, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  Upload,
  Trash2,
  RotateCw,
  RefreshCw,
  CheckCircle2,
  Loader2,
  ClipboardList,
  Lock,
} from 'lucide-react';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest, uploadRequest, extractErrorMessage } from '@/utils/request';
import { buildWhatsAppUrl } from '@/utils/formatters';
import SelectDropdown from '@/components/SelectDropdown';

const rotateImageFile = (file) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.height;
      canvas.height = img.width;
      const ctx = canvas.getContext('2d');
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((90 * Math.PI) / 180);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      URL.revokeObjectURL(objectUrl);
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error('Gagal memproses gambar'));
          const rotatedFile = new File([blob], file.name, { type: file.type || 'image/jpeg' });
          resolve(rotatedFile);
        },
        file.type || 'image/jpeg',
        0.92
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal memuat gambar'));
    };
    img.src = objectUrl;
  });

export default function RegularCustomerOrderPage({ settings }) {
  const [materials, setMaterials] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [images, setImages] = useState([]); // { id, file, preview }
  const replaceInputRef = useRef(null);
  const [replaceIndex, setReplaceIndex] = useState(null);

  const [form, setForm] = useState({
    school_name: '',
    customer_name: '',
    material_type: '',
    quantity: '',
    phone: '',
    address: '',
    notes: '',
  });

  useEffect(() => {
    const fetchMaterials = async () => {
      try {
        const res = await getRequest(API_ENDPOINTS.MATERIALS.LIST, { limit: 100 });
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
  }, []);

  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.preview));
    };
  }, []);

  const handleFilesSelected = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (images.length + files.length > 10) {
      toast.error('Maksimal 10 foto seragam per pesanan.');
      return;
    }
    const newItems = files.map((file) => ({
      id: `${Date.now()}-${Math.random()}`,
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...newItems]);
    e.target.value = '';
  };

  const handleRemoveImage = (idx) => {
    setImages((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleRotateImage = async (idx) => {
    try {
      const item = images[idx];
      const rotatedFile = await rotateImageFile(item.file);
      const newPreview = URL.createObjectURL(rotatedFile);
      URL.revokeObjectURL(item.preview);
      setImages((prev) =>
        prev.map((img, i) => (i === idx ? { ...img, file: rotatedFile, preview: newPreview } : img))
      );
      toast.success('Foto berhasil diputar 90°');
    } catch {
      toast.error('Gagal memutar foto.');
    }
  };

  const triggerReplaceImage = (idx) => {
    setReplaceIndex(idx);
    replaceInputRef.current?.click();
  };

  const handleReplaceFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file || replaceIndex === null) return;
    const newPreview = URL.createObjectURL(file);
    setImages((prev) =>
      prev.map((img, i) => {
        if (i === replaceIndex) {
          URL.revokeObjectURL(img.preview);
          return { ...img, file, preview: newPreview };
        }
        return img;
      })
    );
    setReplaceIndex(null);
    e.target.value = '';
    toast.success('Foto berhasil diganti');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.school_name.trim() || !form.customer_name.trim() || !form.material_type || !form.quantity || !form.phone.trim() || !form.address.trim()) {
      toast.error('Mohon lengkapi seluruh field wajib.');
      return;
    }
    if (Number(form.quantity) < 1) {
      toast.error('Jumlah pesanan minimal 1 pcs.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('school_name', form.school_name.trim());
      fd.append('customer_name', form.customer_name.trim());
      fd.append('material_type', form.material_type);
      fd.append('quantity', String(form.quantity));
      fd.append('phone', form.phone.trim());
      fd.append('address', form.address.trim());
      if (form.notes.trim()) fd.append('notes', form.notes.trim());
      images.forEach((img) => fd.append('images', img.file));

      const res = await uploadRequest(API_ENDPOINTS.ORDERS.CREATE, fd, 'post');
      toast.success(res.message || 'Pesanan berhasil dikirim!');
      setCreatedOrder(res.data);
      images.forEach((img) => URL.revokeObjectURL(img.preview));
      setImages([]);
      setForm({
        school_name: '',
        customer_name: '',
        material_type: '',
        quantity: '',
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
    const waText = `Halo Admin Konveksi Almuslimah, saya baru saja mengirim pesanan Pelanggan Tetap:\nKode Order: *${createdOrder.order_code}*\nSekolah: ${createdOrder.school_name}\nPemesan: ${createdOrder.customer_name}\nBahan: ${createdOrder.material_type}\nJumlah: ${createdOrder.quantity} pcs\nMohon konfirmasi harga satuan & totalnya. Terima kasih.`;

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
            <div className="flex justify-between">
              <span className="text-slate-500">Bahan & Jumlah</span>
              <span className="font-semibold text-slate-800">
                {createdOrder.material_type} ({createdOrder.quantity} pcs)
              </span>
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
              Jenis Bahan (Nama Bahan) <span className="text-rose-500">*</span>
            </label>
            <SelectDropdown
              creatable
              isClearable
              options={materials}
              value={form.material_type}
              onChange={(opt) => setForm({ ...form, material_type: opt ? opt.value : '' })}
              onCreateOption={(inputValue) => {
                const clean = inputValue.trim();
                if (!clean) return;
                const newOption = { value: clean, label: clean };
                setMaterials((prev) =>
                  prev.some((m) => m.value.toLowerCase() === clean.toLowerCase()) ? prev : [newOption, ...prev]
                );
                setForm((prev) => ({ ...prev, material_type: clean }));
              }}
              placeholder="Pilih atau ketik bahan baru..."
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Tidak ada di daftar? Ketik nama bahan lalu klik <strong>+ Tambah bahan</strong> atau tekan Enter.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Jumlah Pesanan (Pcs) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              required
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              placeholder="Contoh: 120"
              className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Harga Satuan
            </label>
            <div className="flex items-center gap-2 px-4 py-2.5 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-500">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Diisi oleh Admin Konveksi</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Total Harga Barang
            </label>
            <div className="flex items-center gap-2 px-4 py-2.5 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-500">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Diisi oleh Admin Konveksi</span>
            </div>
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
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-semibold text-slate-700">
              Foto Seragam (Bisa upload lebih dari 1, edit/putar atau hapus sebelum kirim)
            </label>
            <span className="text-xs text-slate-500">{images.length}/10 foto</span>
          </div>

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-brand-300 bg-brand-50/40 hover:bg-brand-50 rounded-2xl p-6 cursor-pointer transition">
            <Upload className="w-8 h-8 text-brand-700 mb-2" />
            <span className="text-sm font-bold text-brand-800">Klik untuk pilih foto seragam</span>
            <span className="text-xs text-slate-500 mt-1">Format JPG, PNG, WEBP (Maks 5MB per foto)</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFilesSelected}
              className="hidden"
            />
          </label>

          <input
            ref={replaceInputRef}
            type="file"
            accept="image/*"
            onChange={handleReplaceFileChange}
            className="hidden"
          />

          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pt-2">
              {images.map((img, idx) => (
                <div
                  key={img.id}
                  className="relative group rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shadow-sm"
                >
                  <img src={img.preview} alt={`Preview ${idx + 1}`} className="w-full h-32 object-cover" />
                  <div className="p-2 flex items-center justify-between gap-1 bg-white border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleRotateImage(idx)}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
                      title="Putar Foto 90°"
                    >
                      <RotateCw className="w-3.5 h-3.5" /> Putar
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerReplaceImage(idx)}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-50 rounded-lg transition"
                      title="Ganti Foto"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Ganti
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Hapus Foto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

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
