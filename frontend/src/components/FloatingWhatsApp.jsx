import React, { useState } from 'react';
import { X } from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';
import { buildWhatsAppUrl } from '@/utils/formatters';

export default function FloatingWhatsApp({ settings }) {
  const [showBubble, setShowBubble] = useState(true);

  const waUrl = buildWhatsAppUrl(
    settings?.whatsapp,
    'Halo Admin Konveksi Almuslimah, saya perlu bantuan terkait pemesanan seragam.'
  );

  return (
    <div className="fixed bottom-5 right-5 z-40 flex items-center gap-3">
      {/* Floating Title Bubble di samping kiri (bisa di-close) */}
      {showBubble && (
        <div className="relative hidden sm:inline-flex items-center gap-2 bg-white text-slate-800 pl-4 pr-2.5 py-2.5 rounded-2xl shadow-lg border border-slate-200/80 text-xs font-semibold">
          <a href={waUrl} target="_blank" rel="noreferrer" className="hover:opacity-80 transition">
            Perlu bantuan? <strong className="text-[#25D366]">Chat Admin</strong>
          </a>
          <button
            type="button"
            onClick={() => setShowBubble(false)}
            aria-label="Tutup pesan bantuan"
            className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <span className="w-2.5 h-2.5 bg-white border-r border-t border-slate-200/80 rotate-45 absolute -right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      )}

      {/* Floating Circular WhatsApp Icon Button */}
      <a
        href={waUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat WhatsApp Admin"
        className="relative flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-xl shadow-emerald-900/25 transition-transform duration-200 hover:scale-110"
      >
        <WhatsAppIcon className="w-8 h-8 text-white" />
      </a>
    </div>
  );
}
