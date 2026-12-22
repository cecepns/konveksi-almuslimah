import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Bluetooth, Printer, Loader2 } from 'lucide-react';
import Modal from './Modal';
import { formatDate, formatRupiah, getStatusBadge } from '@/utils/formatters';
import { printOrderViaBluetooth } from '@/utils/thermalPrinter';

export default function ReceiptModal({ isOpen, onClose, order, settings }) {
  const [printing, setPrinting] = useState(false);

  if (!order) return null;

  const handleBluetoothPrint = async () => {
    setPrinting(true);
    try {
      await printOrderViaBluetooth(order, settings);
      toast.success('Struk berhasil dikirim ke Printer Bluetooth Thermal!');
    } catch (error) {
      toast.error(error.message || 'Gagal menghubungkan ke printer Bluetooth.');
    } finally {
      setPrinting(false);
    }
  };

  const handleBrowserPrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cetak Struk Pesanan (Thermal 58mm)" size="sm">
      <div className="space-y-4">
        <div
          id="thermal-receipt-print"
          className="mx-auto w-full max-w-[300px] bg-white border border-dashed border-slate-300 rounded-xl p-4 font-mono text-xs text-slate-900 shadow-inner"
        >
          <div className="text-center border-b border-dashed border-slate-400 pb-3 mb-3">
            <p className="font-bold text-sm uppercase">{settings?.site_name || 'KONVEKSI ALMUSLIMAH'}</p>
            <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
              {settings?.address || 'Kebon Timuk, Aik Darek, Batukliang, Lombok Tengah'}
            </p>
            <p className="text-[11px] text-slate-700 mt-0.5">WA: {settings?.whatsapp || '083129083854'}</p>
          </div>

          <div className="space-y-1 border-b border-dashed border-slate-400 pb-3 mb-3">
            <div className="flex justify-between">
              <span>No Order</span>
              <span className="font-bold">{order.order_code}</span>
            </div>
            <div className="flex justify-between">
              <span>Tanggal</span>
              <span>{formatDate(order.order_date)}</span>
            </div>
            <div className="flex justify-between">
              <span>Status</span>
              <span>{getStatusBadge(order.status).label}</span>
            </div>
          </div>

          <div className="space-y-1 border-b border-dashed border-slate-400 pb-3 mb-3">
            <p>
              <span className="text-slate-500">Sekolah:</span> <strong>{order.school_name}</strong>
            </p>
            <p>
              <span className="text-slate-500">Pemesan:</span> {order.customer_name}
            </p>
            <p>
              <span className="text-slate-500">No. HP :</span> {order.phone}
            </p>
            <div className="pt-1 border-t border-dashed border-slate-300 space-y-1.5">
              {order.items && order.items.length > 0 ? (
                order.items.map((it, idx) => (
                  <div key={idx} className="space-y-0.5">
                    <p className="font-bold text-slate-900">{it.uniform_type}</p>
                    <p className="text-[11px] text-slate-600">Bahan: {(it.materials || []).join(', ')}</p>
                    <div className="flex justify-between text-[11px]">
                      <span>
                        {it.quantity} pcs × {it.unit_price ? formatRupiah(it.unit_price) : 'Admin'}
                      </span>
                      <span className="font-semibold">
                        {it.subtotal ? formatRupiah(it.subtotal) : '-'}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <>
                  <p>
                    <span className="text-slate-500">Bahan  :</span> {order.material_type}
                  </p>
                  <div className="flex justify-between pt-1">
                    <span>Jumlah</span>
                    <span>{order.quantity} pcs</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Harga Satuan</span>
                    <span>{order.unit_price ? formatRupiah(order.unit_price) : 'Diisi Admin'}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-between items-center text-sm font-bold border-b border-dashed border-slate-400 pb-3 mb-3">
            <span>TOTAL</span>
            <span>{order.total_price ? formatRupiah(order.total_price) : 'Menunggu Admin'}</span>
          </div>

          <div className="text-center text-[11px] text-slate-600 space-y-0.5">
            <p>Seragam Berkualitas, Pelayanan Terbaik</p>
            <p>Terima kasih atas kepercayaan Anda!</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleBluetoothPrint}
            disabled={printing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 disabled:opacity-60 transition"
          >
            {printing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bluetooth className="w-4 h-4" />}
            {printing ? 'Menghubungkan...' : 'Printer Bluetooth'}
          </button>
          <button
            type="button"
            onClick={handleBrowserPrint}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition"
          >
            <Printer className="w-4 h-4" />
            Print 58mm
          </button>
        </div>
      </div>
    </Modal>
  );
}
