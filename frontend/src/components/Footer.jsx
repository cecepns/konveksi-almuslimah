import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { buildWhatsAppUrl } from '@/utils/formatters';

export default function Footer({ settings }) {
  return (
    <footer className="bg-brand-900 text-white mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img src="/logo-white.png" alt="Konveksi Almuslimah" className="h-12 w-auto object-contain" />
              <div>
                <h3 className="font-bold text-lg">{settings?.site_name || 'Konveksi Almuslimah'}</h3>
                <p className="text-xs text-emerald-200">Seragam Berkualitas, Pelayanan Terbaik</p>
              </div>
            </div>
            <p className="text-sm text-emerald-100/90 leading-relaxed">
              {settings?.about_text ||
                'Konveksi dalam Kebaikan, Bersama Menjahit Masa Depan. Melayani pemesanan seragam sekolah, olahraga, muslim, toga wisuda, dan pakaian dinas.'}
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-gold-400 text-sm uppercase tracking-wider">Kontak & Jam Buka</h4>
            <div className="space-y-2.5 text-sm text-emerald-100">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
                <span>
                  {settings?.address ||
                    'Kebon Timuk, Jalan Pancordao - Kembang Kerang 2, Desa Aik Darek, Kec. Batukliang, Lombok Tengah, NTB'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-gold-400 shrink-0" />
                <a
                  href={buildWhatsAppUrl(settings?.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-gold-400 transition"
                >
                  {settings?.whatsapp || '083129083854'} (WhatsApp Admin)
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-gold-400 shrink-0" />
                <span>{settings?.email || 'admin@konveksialmuslimah.com'}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
                <span>
                  {settings?.operational_hours ||
                    'Pagi: 08.00 - 12.30 | Istirahat: 12.30 - 13.30 | Siang/Sore: 13.30 - 17.00'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-gold-400 text-sm uppercase tracking-wider">Menu Cepat</h4>
            <ul className="space-y-2 text-sm text-emerald-100">
              <li>
                <Link to="/" className="hover:text-gold-400 transition">
                  Katalog Produk (Pelanggan Baru)
                </Link>
              </li>
              <li>
                <Link to="/pelanggan-tetap" className="hover:text-gold-400 transition">
                  Form Pemesanan (Pelanggan Tetap)
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-gold-400 transition">
                  Login Admin Konveksi
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-emerald-800 mt-10 pt-6 text-center text-xs text-emerald-200/80">
          &copy; {new Date().getFullYear()} {settings?.site_name || 'Konveksi Almuslimah'}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
