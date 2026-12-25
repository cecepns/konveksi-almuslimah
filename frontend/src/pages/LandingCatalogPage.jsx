import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination as SwiperPagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import {
  Search,
  ShoppingBag,
  ClipboardList,
  CheckCircle2,
  Gift,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest } from '@/utils/request';
import { buildWhatsAppUrl, formatRupiah, getImageUrl, PRODUCT_CATEGORIES } from '@/utils/formatters';
import { useDebounce } from '@/hooks/useDebounce';
import SelectDropdown from '@/components/SelectDropdown';
import { createAsyncProductCategoryLoader } from '@/utils/asyncLoaders';
import { CardSkeleton, EmptyState } from '@/components/LoadingSkeleton';

const UNIFORM_SERVICES = [
  'Seragam Sekolah (SD/SMP/SMA)',
  'Seragam Olah Raga',
  'Seragam Muslim & TPQ',
  'Toga Wisuda Anak & Dewasa',
  'Tabung Wisuda (Selongong)',
  'Pakaian Dinas (Organisasi) & PDH',
  'Manasik Haji Anak & Jas Anak',
  'Medali, Pin & Atribut Sekolah',
];

const BONUSES = ['Topi / Peci', 'Mug / Tumbler', 'Map Eksklusif', 'Stiker Eksklusif', 'Bonus Menarik Lainnya'];

export default function LandingCatalogPage({ settings }) {
  const [banners, setBanners] = useState([]);
  const [bannersLoading, setBannersLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(PRODUCT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const prevRef = useRef(null);
  const nextRef = useRef(null);
  const loadCategoryOptions = useMemo(() => createAsyncProductCategoryLoader({ includeAll: true }), []);

  useEffect(() => {
    const fetchBanners = async () => {
      setBannersLoading(true);
      try {
        const res = await getRequest(API_ENDPOINTS.BANNERS.LIST, { is_active: 1, limit: 10 });
        setBanners(res.data || []);
      } catch {
        setBanners([]);
      } finally {
        setBannersLoading(false);
      }
    };
    fetchBanners();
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
        is_active: 1,
        limit: 50,
        search: debouncedSearch,
        category,
      });
      setProducts(res.data || []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const categoryOptions = [{ value: '', label: 'Semua Kategori' }, ...categories];

  return (
    <div className="space-y-14 pb-8">
      {/* Hero / Banner Section */}
      <section className="relative bg-gradient-to-br from-brand-900 via-brand-800 to-emerald-700 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#facc15_1px,transparent_1px)] [background-size:20px_20px]" />

        {bannersLoading ? (
          <div className="relative z-10 lg:min-h-[520px] flex items-center">
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-16 py-10 lg:py-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-pulse">
                <div className="lg:col-span-6 space-y-5 order-2 lg:order-1">
                  <div className="h-10 sm:h-12 bg-white/20 rounded-xl w-4/5" />
                  <div className="h-10 sm:h-12 bg-white/20 rounded-xl w-2/3" />
                  <div className="space-y-2.5 pt-1">
                    <div className="h-4 bg-white/15 rounded-lg w-full max-w-lg" />
                    <div className="h-4 bg-white/15 rounded-lg w-5/6 max-w-md" />
                  </div>
                  <div className="flex gap-3 pt-2">
                    <div className="h-11 w-40 bg-gold-400/30 rounded-xl" />
                    <div className="h-11 w-40 bg-white/15 rounded-xl" />
                  </div>
                </div>
                <div className="lg:col-span-6 order-1 lg:order-2">
                  <div className="rounded-2xl bg-white/15 border-4 border-white/15 aspect-[16/9]" />
                </div>
              </div>
            </div>
          </div>
        ) : banners.length > 0 ? (
          <div className="relative z-10 lg:min-h-[520px] flex items-center">
            {banners.length > 1 && (
              <>
                <button
                  ref={prevRef}
                  type="button"
                  aria-label="Banner Sebelumnya"
                  className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-sm border border-white/25 text-white absolute left-4 lg:left-6 top-1/2 -translate-y-1/2 z-20 transition shadow-lg"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  ref={nextRef}
                  type="button"
                  aria-label="Banner Berikutnya"
                  className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-sm border border-white/25 text-white absolute right-4 lg:right-6 top-1/2 -translate-y-1/2 z-20 transition shadow-lg"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <Swiper
              modules={[Autoplay, Navigation, SwiperPagination]}
              spaceBetween={0}
              slidesPerView={1}
              speed={700}
              loop={banners.length > 1}
              autoplay={banners.length > 1 ? { delay: 5000, disableOnInteraction: false } : false}
              pagination={{ clickable: true }}
              navigation={{
                prevEl: prevRef.current,
                nextEl: nextRef.current,
              }}
              onBeforeInit={(swiper) => {
                swiper.params.navigation.prevEl = prevRef.current;
                swiper.params.navigation.nextEl = nextRef.current;
              }}
              className="hero-swiper w-full"
            >
              {banners.map((banner) => {
                const hasLink = Boolean(banner.cta_link && banner.cta_link.trim() !== '');
                const isExternal = hasLink && /^https?:\/\//i.test(banner.cta_link);

                return (
                  <SwiperSlide key={banner.id}>
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-16 py-10 lg:py-20">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-8">
                        <div className="lg:col-span-6 space-y-5 order-2 lg:order-1">
                          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight">
                            {banner.title}
                          </h1>
                          {banner.subtitle && (
                            <p className="text-emerald-100 text-base sm:text-lg leading-relaxed">{banner.subtitle}</p>
                          )}
                          <div className="flex flex-wrap gap-3 pt-2">
                            {hasLink &&
                              (isExternal ? (
                                <a
                                  href={banner.cta_link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gold-400 text-brand-900 font-bold text-sm hover:bg-gold-500 transition shadow-lg"
                                >
                                  {banner.cta_text || 'Pesan Sekarang'}
                                  <ArrowRight className="w-4 h-4" />
                                </a>
                              ) : (
                                <Link
                                  to={banner.cta_link}
                                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gold-400 text-brand-900 font-bold text-sm hover:bg-gold-500 transition shadow-lg"
                                >
                                  {banner.cta_text || 'Pesan Sekarang'}
                                  <ArrowRight className="w-4 h-4" />
                                </Link>
                              ))}
                            <a
                              href={buildWhatsAppUrl(
                                settings?.whatsapp,
                                'Halo Admin Konveksi Almuslimah, saya ingin tanya seputar pemesanan seragam.'
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 text-white font-semibold text-sm hover:bg-white/25 transition"
                            >
                              <WhatsAppIcon className="w-4 h-4" />
                              Hubungi Admin WA
                            </a>
                          </div>
                        </div>

                        <div className="lg:col-span-6 order-1 lg:order-2">
                          <div className="rounded-2xl overflow-hidden shadow-2xl border-4 border-white/20 bg-white/10 aspect-[16/9]">
                            <img
                              src={getImageUrl(banner.image)}
                              alt={banner.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </SwiperSlide>
                );
              })}
            </Swiper>
          </div>
        ) : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 relative z-10">
            <div className="flex flex-col items-center gap-6">
              <div className="rounded-3xl overflow-hidden shadow-2xl border-4 border-white/20 bg-white max-w-md w-full">
                <img
                  src="/hero-poster.jpg"
                  alt="Promo Pemesanan Seragam Konveksi Almuslimah"
                  className="w-full h-auto object-cover"
                />
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                <a
                  href="#katalog"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gold-400 text-brand-900 font-bold text-sm hover:bg-gold-500 transition shadow-lg"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Lihat Katalog Produk
                </a>
                <Link
                  to="/pelanggan-tetap"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-brand-900 font-bold text-sm hover:bg-emerald-50 transition shadow-lg"
                >
                  <ClipboardList className="w-4 h-4" />
                  Form Pelanggan Tetap
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Catalog Section (Pelanggan Baru) */}
      <section id="katalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-700">Katalog Pelanggan Baru</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Pilihan Produk & Jenis Bahan
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Klik produk untuk melihat detail spesifikasi bahan, lalu pesan langsung via WhatsApp Admin.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari produk atau bahan..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>
            <div className="sm:w-56">
              <SelectDropdown
                options={categoryOptions}
                loadOptions={loadCategoryOptions}
                defaultOptions={categoryOptions}
                value={category}
                onChange={(opt) => setCategory(opt ? opt.value : '')}
                placeholder="Semua Kategori"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <CardSkeleton count={6} />
        ) : products.length === 0 ? (
          <EmptyState
            title="Produk belum ditemukan"
            description="Coba ubah kata kunci pencarian atau kategori untuk melihat produk lainnya."
          />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {products.map((product) => (
              <div
                key={product.id}
                className="group bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col"
              >
                <Link to={`/produk/${product.id}`} className="block relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  {product.image ? (
                    <img
                      src={getImageUrl(product.image)}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-emerald-100 text-brand-700 p-3 sm:p-6 text-center">
                      <ShoppingBag className="w-8 h-8 sm:w-12 sm:h-12 mb-1 sm:mb-2 opacity-60" />
                      <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider">{product.category}</span>
                    </div>
                  )}
                  <span className="absolute top-2 left-2 sm:top-3 sm:left-3 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-white/90 backdrop-blur-sm text-brand-800 text-[10px] sm:text-xs font-bold shadow-sm max-w-[85%] truncate">
                    {product.category}
                  </span>
                </Link>

                <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between space-y-3 sm:space-y-4">
                  <div>
                    <Link to={`/produk/${product.id}`}>
                      <h3 className="text-sm sm:text-lg font-bold text-slate-900 group-hover:text-brand-700 transition line-clamp-2">
                        {product.name}
                      </h3>
                    </Link>
                    {product.material && (
                      <p className="text-[11px] sm:text-xs font-medium text-slate-500 mt-1 line-clamp-1">Bahan: {product.material}</p>
                    )}

                    {Number(product.show_price) === 1 && (
                      <div className="mt-2 sm:mt-3">
                        <p className="text-sm sm:text-lg font-extrabold text-brand-700">{formatRupiah(product.price)}</p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2.5 pt-2 border-t border-slate-100">
                    <Link
                      to={`/produk/${product.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl border border-slate-200 text-slate-700 text-[11px] sm:text-xs font-bold hover:bg-slate-50 transition"
                    >
                      Lihat Detail
                    </Link>
                    <a
                      href={buildWhatsAppUrl(
                        settings?.whatsapp,
                        `Halo Admin Konveksi Almuslimah, saya tertarik memesan produk: *${product.name}*. Mohon info lebih lanjut.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-brand-700 text-white text-[11px] sm:text-xs font-bold hover:bg-brand-800 transition"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                      Pesan WA
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Services & Bonus Section (from Brochure) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <h3 className="text-xl font-extrabold text-slate-900 mb-4">Layanan & Jenis Seragam</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {UNIFORM_SERVICES.map((item) => (
                <div key={item} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-brand-50/60 border border-brand-100">
                  <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
                  <span className="text-sm font-medium text-slate-800">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-gradient-to-br from-brand-800 to-brand-900 text-white rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col justify-between space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-400 text-brand-900 text-xs font-extrabold mb-4">
                <Gift className="w-3.5 h-3.5" /> BONUS MENARIK
              </div>
              <h3 className="text-xl font-extrabold">Keuntungan Pesan di Almuslimah</h3>
              <ul className="mt-4 space-y-2.5">
                {BONUSES.map((bonus) => (
                  <li key={bonus} className="flex items-center gap-2.5 text-sm text-emerald-100">
                    <CheckCircle2 className="w-4 h-4 text-gold-400 shrink-0" />
                    {bonus}
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-emerald-700/80">
              <p className="text-xs text-emerald-200 mb-2">Sudah menjadi pelanggan tetap kami?</p>
              <Link
                to="/pelanggan-tetap"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gold-400 text-brand-900 font-bold text-sm hover:bg-gold-500 transition"
              >
                <ClipboardList className="w-4 h-4" />
                Isi Form Pemesanan Pelanggan Tetap
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
