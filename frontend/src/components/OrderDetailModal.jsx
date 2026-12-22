import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Printer, Edit3, MapPin, Phone, Calendar, FileText, ZoomIn } from 'lucide-react';
import Modal from './Modal';
import { formatDate, formatRupiah, getImageUrl, getStatusBadge } from '@/utils/formatters';

export default function OrderDetailModal({ isOpen, onClose, order, onPrint, onEdit }) {
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    if (!isOpen) setLightboxIndex(null);
  }, [isOpen]);

  useEffect(() => {
    if (lightboxIndex === null || !order?.images?.length) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') setLightboxIndex((prev) => (prev + 1) % order.images.length);
      if (e.key === 'ArrowLeft') setLightboxIndex((prev) => (prev - 1 + order.images.length) % order.images.length);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, order?.images?.length]);

  if (!order) return null;
  const badge = getStatusBadge(order.status);
  const images = order.images || [];

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title={`Detail Pesanan ${order.order_code}`} size="xl">
        <div className="space-y-6">
          {/* Header Info */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div>
              <p className="text-xs text-slate-500">Kode Pesanan</p>
              <p className="text-lg font-extrabold text-brand-800">{order.order_code}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs text-slate-500 flex items-center justify-end gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Tanggal Order
                </p>
                <p className="text-sm font-semibold text-slate-800">{formatDate(order.order_date)}</p>
              </div>
              <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${badge.color}`}>
                {badge.label}
              </span>
            </div>
          </div>

          {/* Customer Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-2xl border border-slate-200 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Informasi Pemesan</p>
              <p className="font-bold text-slate-900 text-base">{order.school_name}</p>
              <p className="text-slate-700">Pemesan: <strong>{order.customer_name}</strong></p>
              <p className="text-slate-700 flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-brand-700" /> {order.phone}
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Alamat & Catatan</p>
              <p className="text-slate-700 flex items-start gap-1.5">
                <MapPin className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
                <span>{order.address}</span>
              </p>
              {order.notes && (
                <p className="text-slate-600 flex items-start gap-1.5 pt-1 border-t border-slate-100">
                  <FileText className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>{order.notes}</span>
                </p>
              )}
            </div>
          </div>

          {/* Items Breakdown */}
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-slate-800">Rincian Seragam Dipesan</h4>
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Jenis Seragam</th>
                    <th className="px-4 py-2.5">Jenis Bahan</th>
                    <th className="px-4 py-2.5 text-center">Qty</th>
                    <th className="px-4 py-2.5 text-right">Harga Satuan</th>
                    <th className="px-4 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.items && order.items.length > 0 ? (
                    order.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{it.uniform_type}</td>
                        <td className="px-4 py-2.5 text-slate-600">{(it.materials || []).join(', ')}</td>
                        <td className="px-4 py-2.5 text-center font-semibold">{it.quantity} pcs</td>
                        <td className="px-4 py-2.5 text-right text-slate-700">
                          {it.unit_price ? formatRupiah(it.unit_price) : <span className="text-amber-600 text-xs">Belum diisi</span>}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-slate-900">
                          {it.subtotal ? formatRupiah(it.subtotal) : '-'}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">Seragam</td>
                      <td className="px-4 py-2.5 text-slate-600">{order.material_type}</td>
                      <td className="px-4 py-2.5 text-center font-semibold">{order.quantity} pcs</td>
                      <td className="px-4 py-2.5 text-right">
                        {order.unit_price ? formatRupiah(order.unit_price) : '-'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold">
                        {order.total_price ? formatRupiah(order.total_price) : '-'}
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-brand-50/60 border-t border-slate-200">
                  <tr>
                    <td colSpan={2} className="px-4 py-3 font-bold text-slate-800">
                      Total Keseluruhan
                    </td>
                    <td className="px-4 py-3 text-center font-extrabold text-brand-800">{order.quantity} pcs</td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3 text-right text-base font-extrabold text-brand-800">
                      {order.total_price ? formatRupiah(order.total_price) : 'Belum diisi'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Photo Gallery */}
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-slate-800">
              Foto Seragam ({images.length})
              {images.length > 0 && <span className="text-xs font-normal text-slate-500 ml-2">Klik foto untuk memperbesar</span>}
            </h4>
            {images.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-50 p-4 rounded-xl border border-dashed border-slate-200">
                Tidak ada foto seragam yang dilampirkan.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="group relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 hover:border-brand-600 transition"
                  >
                    <img
                      src={getImageUrl(img.image_path)}
                      alt={img.caption || `Foto Seragam ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/35 flex items-center justify-center transition">
                      <ZoomIn className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-slate-100">
            {onPrint && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPrint(order);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 text-brand-800 border border-emerald-200 text-sm font-bold hover:bg-emerald-100 transition"
              >
                <Printer className="w-4 h-4" /> Cetak Struk
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(order);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 text-white text-sm font-bold hover:bg-brand-800 transition"
              >
                <Edit3 className="w-4 h-4" /> Edit / Isi Harga
              </button>
            )}
          </div>
        </div>
      </Modal>

      {/* Lightbox Fullscreen Image Preview */}
      {lightboxIndex !== null && images[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition"
            aria-label="Tutup preview"
          >
            <X className="w-6 h-6" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) => (prev - 1 + images.length) % images.length);
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition"
                aria-label="Foto sebelumnya"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) => (prev + 1) % images.length);
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition"
                aria-label="Foto berikutnya"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div className="max-w-4xl max-h-[85vh] flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <img
              src={getImageUrl(images[lightboxIndex].image_path)}
              alt={`Preview ${lightboxIndex + 1}`}
              className="max-w-full max-h-[78vh] object-contain rounded-xl shadow-2xl"
            />
            <p className="text-xs text-slate-300 font-medium">
              Foto {lightboxIndex + 1} dari {images.length}
              {images[lightboxIndex].caption ? ` • ${images[lightboxIndex].caption}` : ''}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
