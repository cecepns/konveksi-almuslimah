import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, Layers, ClipboardList, CheckCircle2 } from 'lucide-react';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest } from '@/utils/request';
import { buildWhatsAppUrl, formatRupiah, getImageUrl } from '@/utils/formatters';

export default function ProductDetailPage({ settings }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getRequest(API_ENDPOINTS.PRODUCTS.DETAIL(id));
        setProduct(res.data);
      } catch (err) {
        setError('Produk tidak ditemukan atau telah dihapus.');
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-6 w-36 bg-slate-200 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-80 bg-slate-200 rounded-2xl" />
          <div className="space-y-4">
            <div className="h-8 bg-slate-200 rounded w-3/4" />
            <div className="h-6 bg-slate-200 rounded w-1/3" />
            <div className="h-32 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-2xl font-bold text-slate-800">{error || 'Produk tidak ditemukan'}</h2>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const waMessage = `Halo Admin ${settings?.site_name || 'Konveksi Almuslimah'}, saya ingin memesan produk:\n*${product.name}*\nKategori: ${product.category}${
    product.material ? `\nBahan: ${product.material}` : ''
  }\nMohon informasi detail dan estimasi pengerjaan.`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-brand-700 mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog Produk
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 bg-slate-100 flex items-center justify-center min-h-[320px]">
            {product.image ? (
              <img
                src={getImageUrl(product.image)}
                alt={product.name}
                className="w-full h-full object-cover max-h-[480px]"
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-10 text-brand-700 text-center">
                <ShoppingBag className="w-16 h-16 mb-3 opacity-60" />
                <p className="font-bold text-sm">{product.category}</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-brand-50 text-brand-800 text-xs font-bold border border-brand-200">
                  {product.category}
                </span>
                {product.material && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                    <Layers className="w-3.5 h-3.5" /> Bahan: {product.material}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{product.name}</h1>

              {Number(product.show_price) === 1 && (
                <div>
                  <p className="text-xs text-slate-500">Estimasi Harga Mulai</p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-brand-700">{formatRupiah(product.price)}</p>
                </div>
              )}

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Deskripsi & Spesifikasi
                </h3>
                {product.description ? (
                  <div
                    className="prose prose-sm max-w-none text-slate-600 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: product.description }}
                  />
                ) : (
                  <p className="text-sm text-slate-500">Tidak ada deskripsi tambahan.</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
                  Jahitan rapi & QC ketat
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
                  Bisa custom ukuran & bordir
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100">
              <a
                href={buildWhatsAppUrl(settings?.whatsapp, waMessage)}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-brand-700 text-white font-bold text-sm hover:bg-brand-800 transition shadow-md"
              >
                <WhatsAppIcon className="w-5 h-5" />
                Pesan Langsung via WhatsApp
              </a>
              <Link
                to="/pelanggan-tetap"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-brand-200 bg-brand-50 text-brand-800 font-bold text-sm hover:bg-brand-100 transition"
              >
                <ClipboardList className="w-4 h-4" />
                Form Pelanggan Tetap
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
