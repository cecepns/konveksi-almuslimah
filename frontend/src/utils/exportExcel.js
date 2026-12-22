import * as XLSX from 'xlsx';
import { formatDate, getStatusBadge } from './formatters';

export const exportOrdersToExcel = (orders = [], filenamePrefix = 'Laporan-Pesanan-Konveksi-Almuslimah') => {
  const rows = orders.map((order, idx) => {
    const itemsDetail =
      order.items && order.items.length > 0
        ? order.items
            .map(
              (it) =>
                `${it.uniform_type} [${(it.materials || []).join(', ')}] x ${it.quantity} pcs` +
                (it.unit_price ? ` @ Rp${Number(it.unit_price).toLocaleString('id-ID')}` : '')
            )
            .join(' | ')
        : order.material_type;

    return {
      No: idx + 1,
      'Kode Pesanan': order.order_code,
      Tanggal: formatDate(order.order_date),
      'Nama Sekolah / Instansi': order.school_name,
      'Nama Pemesan': order.customer_name,
      'No. HP / WA': order.phone,
      Alamat: order.address,
      'Rincian Seragam & Bahan': itemsDetail,
      'Total Jumlah (Pcs)': Number(order.quantity || 0),
      'Total Harga (Rp)': order.total_price ? Number(order.total_price) : 0,
      Status: getStatusBadge(order.status).label,
      Catatan: order.notes || '-',
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 5 },
    { wch: 18 },
    { wch: 14 },
    { wch: 28 },
    { wch: 22 },
    { wch: 16 },
    { wch: 35 },
    { wch: 20 },
    { wch: 13 },
    { wch: 18 },
    { wch: 18 },
    { wch: 22 },
    { wch: 25 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Laporan Pesanan');

  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${filenamePrefix}-${today}.xlsx`);
};
