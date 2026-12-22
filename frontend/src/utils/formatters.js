export const formatRupiah = (value) => {
  if (value === null || value === undefined || value === '') return 'Belum ditentukan';
  const num = Number(value);
  if (Number.isNaN(num)) return 'Belum ditentukan';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

export const toISODate = (dateObj) => {
  if (!dateObj) return '';
  if (typeof dateObj === 'string') return dateObj.slice(0, 10);
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('blob:') || path.startsWith('data:')) return path;
  const base = import.meta.env.VITE_UPLOADS_URL || 'https://api.kingcreativestudio.my.id/konveksi-almuslimah';
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
};

export const buildWhatsAppUrl = (phone, message = '') => {
  let clean = String(phone || '083129083854').replace(/\D/g, '');
  if (clean.startsWith('0')) {
    clean = `62${clean.slice(1)}`;
  } else if (!clean.startsWith('62')) {
    clean = `62${clean}`;
  }
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${clean}${encoded ? `?text=${encoded}` : ''}`;
};

export const ORDER_STATUS_OPTIONS = [
  { value: 'pending', label: 'Menunggu Konfirmasi', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  { value: 'confirmed', label: 'Dikonfirmasi', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { value: 'production', label: 'Proses Jahit / Produksi', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { value: 'completed', label: 'Selesai', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { value: 'cancelled', label: 'Dibatalkan', color: 'bg-rose-100 text-rose-800 border-rose-200' },
];

export const getStatusBadge = (status) => {
  return (
    ORDER_STATUS_OPTIONS.find((item) => item.value === status) || {
      value: status,
      label: status || 'Pending',
      color: 'bg-slate-100 text-slate-700 border-slate-200',
    }
  );
};

export const PRODUCT_CATEGORIES = [
  { value: 'Seragam Sekolah', label: 'Seragam Sekolah' },
  { value: 'Seragam Olahraga', label: 'Seragam Olahraga' },
  { value: 'Seragam Muslim', label: 'Seragam Muslim' },
  { value: 'Toga Wisuda', label: 'Toga Wisuda & Tabung' },
  { value: 'Pakaian Dinas', label: 'Pakaian Dinas (PDH/Organisasi)' },
  { value: 'Atribut & Medali', label: 'Atribut Sekolah, Medali & Pin' },
  { value: 'Lainnya', label: 'Lainnya' },
];

export const UNIFORM_TYPE_OPTIONS = [
  { value: 'Seragam Sekolah', label: 'Seragam Sekolah' },
  { value: 'Seragam Olahraga', label: 'Seragam Olahraga' },
  { value: 'Seragam Muslim', label: 'Seragam Muslim' },
  { value: 'Toga Wisuda', label: 'Toga Wisuda' },
  { value: 'Pakaian Dinas (PDH)', label: 'Pakaian Dinas (PDH)' },
  { value: 'Manasik Haji Anak', label: 'Manasik Haji Anak' },
  { value: 'Jas Anak', label: 'Jas Anak' },
  { value: 'Atribut & Lainnya', label: 'Atribut & Lainnya' },
];
