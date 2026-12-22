import ReceiptPrinterEncoder from '@point-of-sale/receipt-printer-encoder';
import { formatDate, formatRupiah, getStatusBadge } from './formatters';

export const buildThermalReceiptBytes = (order, settings = {}) => {
  const encoder = new ReceiptPrinterEncoder();
  const storeName = settings.site_name || 'KONVEKSI ALMUSLIMAH';
  const address = settings.address || 'Aik Darek, Kec. Batukliang, Lombok Tengah';
  const phone = settings.whatsapp || '083129083854';

  let chain = encoder
    .initialize()
    .codepage('cp437')
    .align('center')
    .bold(true)
    .line(storeName.toUpperCase())
    .bold(false)
    .line(address.slice(0, 32))
    .line(`WA: ${phone}`)
    .line('--------------------------------')
    .align('left')
    .line(`No Order : ${order.order_code}`)
    .line(`Tanggal  : ${formatDate(order.order_date)}`)
    .line(`Status   : ${getStatusBadge(order.status).label}`)
    .line('--------------------------------')
    .line(`Sekolah  : ${order.school_name}`)
    .line(`Pemesan  : ${order.customer_name}`)
    .line(`No HP    : ${order.phone}`)
    .line('--------------------------------');

  if (order.items && order.items.length > 0) {
    order.items.forEach((it) => {
      chain = chain
        .bold(true)
        .line(it.uniform_type)
        .bold(false)
        .line(`Bahan: ${(it.materials || []).join(', ')}`)
        .line(`${it.quantity} pcs x ${it.unit_price ? formatRupiah(it.unit_price) : 'Admin'}`)
        .line(`Subtotal: ${it.subtotal ? formatRupiah(it.subtotal) : '-'}`);
    });
  } else {
    chain = chain
      .line(`Bahan    : ${order.material_type}`)
      .line(`Jumlah   : ${order.quantity} pcs`)
      .line(`Harga/pc : ${order.unit_price ? formatRupiah(order.unit_price) : 'Admin'}`);
  }

  const result = chain
    .line('--------------------------------')
    .bold(true)
    .line(`TOTAL    : ${order.total_price ? formatRupiah(order.total_price) : 'Menunggu Admin'}`)
    .bold(false)
    .line('--------------------------------')
    .align('center')
    .line('Seragam Berkualitas,')
    .line('Pelayanan Terbaik')
    .line('Terima Kasih!')
    .newline()
    .newline()
    .cut()
    .encode();

  return result;
};

export const printOrderViaBluetooth = async (order, settings = {}) => {
  if (!navigator.bluetooth) {
    throw new Error(
      'Browser Anda tidak mendukung Web Bluetooth. Gunakan Chrome/Edge di Android/Desktop atau gunakan tombol Print 58mm.'
    );
  }

  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: [
      '000018f0-0000-1000-8000-00805f9b34fb',
      '49535343-fe7d-4ae5-8fa9-9fafd205e455',
      'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
    ],
  });

  const server = await device.gatt.connect();
  const services = await server.getPrimaryServices();

  let targetCharacteristic = null;
  for (const service of services) {
    const characteristics = await service.getCharacteristics();
    for (const char of characteristics) {
      if (char.properties.write || char.properties.writeWithoutResponse) {
        targetCharacteristic = char;
        break;
      }
    }
    if (targetCharacteristic) break;
  }

  if (!targetCharacteristic) {
    throw new Error('Printer Bluetooth terhubung, namun characteristic tulis tidak ditemukan.');
  }

  const bytes = buildThermalReceiptBytes(order, settings);
  const chunkSize = 100;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.slice(i, i + chunkSize);
    if (targetCharacteristic.properties.writeWithoutResponse) {
      await targetCharacteristic.writeValueWithoutResponse(chunk);
    } else {
      await targetCharacteristic.writeValue(chunk);
    }
  }

  return true;
};
