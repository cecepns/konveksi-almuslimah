import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest } from '@/utils/request';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import AdminLayout from '@/components/AdminLayout';
import LandingCatalogPage from '@/pages/LandingCatalogPage';
import ProductDetailPage from '@/pages/ProductDetailPage';
import RegularCustomerOrderPage from '@/pages/RegularCustomerOrderPage';
import AdminLoginPage from '@/pages/admin/AdminLoginPage';
import AdminDashboardPage from '@/pages/admin/AdminDashboardPage';
import AdminOrdersPage from '@/pages/admin/AdminOrdersPage';
import AdminProductsPage from '@/pages/admin/AdminProductsPage';
import AdminBannersPage from '@/pages/admin/AdminBannersPage';
import AdminMaterialsPage from '@/pages/admin/AdminMaterialsPage';
import AdminUniformTypesPage from '@/pages/admin/AdminUniformTypesPage';
import AdminProductCategoriesPage from '@/pages/admin/AdminProductCategoriesPage';
import AdminModeSelectPage from '@/pages/admin/AdminModeSelectPage';
import AdminReportsPage from '@/pages/admin/AdminReportsPage';
import AdminSettingsPage from '@/pages/admin/AdminSettingsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PublicLayout({ settings }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar settings={settings} />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer settings={settings} />
      <FloatingWhatsApp settings={settings} />
    </div>
  );
}

function RequireAuth({ children }) {
  const token = localStorage.getItem('ka_token');
  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}

function ProtectedRoute() {
  return (
    <RequireAuth>
      <AdminLayout />
    </RequireAuth>
  );
}

export default function App() {
  const [settings, setSettings] = useState({
    site_name: 'Konveksi Almuslimah',
    tagline: 'Tampil Rapi, Kompak, dan Penuh Semangat Bersama Konveksi Almuslimah!',
    whatsapp: '083129083854',
    email: 'admin@konveksialmuslimah.com',
    address: 'Kebon Timuk, Jalan Pancordao - Kembang Kerang 2, Desa Aik Darek, Kec. Batukliang, Lombok Tengah, NTB',
    operational_hours: 'Pagi: 08.00 - 12.30 | Istirahat: 12.30 - 13.30 | Siang/Sore: 13.30 - 17.00',
  });

  useEffect(() => {
    getRequest(API_ENDPOINTS.SETTINGS.GET)
      .then((res) => {
        if (res.data) setSettings(res.data);
      })
      .catch(() => {});
  }, []);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
      <Routes>
        {/* Public Routes (Pelanggan Baru & Pelanggan Tetap) */}
        <Route element={<PublicLayout settings={settings} />}>
          <Route path="/" element={<LandingCatalogPage settings={settings} />} />
          <Route path="/produk/:id" element={<ProductDetailPage settings={settings} />} />
          <Route path="/pelanggan-tetap" element={<RegularCustomerOrderPage settings={settings} />} />
        </Route>

        {/* Admin Auth */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin/pilih-menu"
          element={
            <RequireAuth>
              <AdminModeSelectPage />
            </RequireAuth>
          }
        />

        {/* Protected Admin Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<Navigate to="/admin/pilih-menu" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/orders" element={<AdminOrdersPage settings={settings} />} />
          <Route path="/admin/products" element={<AdminProductsPage />} />
          <Route path="/admin/product-categories" element={<AdminProductCategoriesPage />} />
          <Route path="/admin/banners" element={<AdminBannersPage />} />
          <Route path="/admin/materials" element={<AdminMaterialsPage />} />
          <Route path="/admin/uniform-types" element={<AdminUniformTypesPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage settings={settings} />} />
          <Route path="/admin/settings" element={<AdminSettingsPage onSettingsUpdated={setSettings} />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
