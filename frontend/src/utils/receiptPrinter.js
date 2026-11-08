/**
 * Modul pencetak struk thermal kasir menggunakan metode Isolated Iframe.
 * Metode ini mengisolasi dokumen struk dari DOM aplikasi React sehingga:
 * 1. Tidak terpengaruh posisi fixed/center modal di layar (tidak turun ke tengah kertas).
 * 2. Tidak terpotong oleh overflow/scroll container modal (pas 1 lembar kertas).
 * 3. Bekerja konsisten di semua peramban (Chrome, Edge, Safari, Android) dan printer thermal (58mm/80mm)
 *    maupun cetak PDF (Microsoft Print to PDF / Save as PDF).
 */

import { STORE_PROFILE } from '../data/mockData';
import { formatRupiah, formatTanggal } from './formatters';
import { DEFAULT_CASHIER_SETTINGS } from './receiptSettings';

/**
 * Menghasilkan markup HTML mandiri dan CSS cetak thermal untuk struk kasir.
 * @param {object} transaction - Objek data transaksi kasir.
 * @param {object} settings - Pengaturan catatan kaki struk.
 * @param {'58mm' | '80mm'} paperWidth - Lebar kertas thermal yang dipilih.
 * @returns {string} String HTML lengkap siap cetak.
 */
export function generateReceiptHtml(transaction, settings = {}, paperWidth = '58mm') {
  if (!transaction) return '';

  const is80mm = paperWidth === '80mm';
  const contentWidth = is80mm ? '74mm' : '52mm';
  const fontSize = is80mm ? '12px' : '10.5px';
  const titleSize = is80mm ? '15px' : '13px';
  const footerText = settings.receiptFooter || DEFAULT_CASHIER_SETTINGS.receiptFooter;

  const totalItemCount = (transaction.items || []).reduce(
    (acc, curr) => acc + (curr.qty || 1),
    0
  );

  const itemsHtml = (transaction.items || [])
    .map((item) => {
      const subtotal = item.subtotal || (item.price || 0) * (item.qty || 1);
      return `
        <div class="item-block">
          <div class="item-title">${item.name}</div>
          <div class="item-row">
            <span>${item.qty} x ${formatRupiah(item.price)}</span>
            <span class="bold">${formatRupiah(subtotal)}</span>
          </div>
        </div>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Struk_${transaction.id}</title>
  <style>
    @page {
      size: ${is80mm ? '80mm auto' : '58mm auto'};
      margin: 0mm;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    html, body {
      background: #ffffff !important;
      color: #000000 !important;
      font-family: 'Courier New', Courier, 'Lucida Console', monospace;
      font-size: ${fontSize};
      line-height: 1.35;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body {
      width: ${contentWidth};
      margin: 0 auto;
      padding: 4mm 1.5mm 6mm 1.5mm;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .bold { font-weight: bold; }
    .uppercase { text-transform: uppercase; }
    
    /* Header Toko */
    .store-header {
      text-align: center;
      padding-bottom: 4px;
    }
    .store-title {
      font-size: ${titleSize};
      font-weight: 900;
      letter-spacing: 0.5px;
      margin-bottom: 2px;
    }
    .store-sub {
      font-size: 9.5px;
      line-height: 1.25;
      color: #111;
    }
    
    /* Garis Pemisah Thermal Putus-putus */
    .dashed-line {
      border-top: 1px dashed #000000;
      margin: 5px 0;
      height: 0;
    }
    
    /* Meta Transaksi */
    .meta-table {
      width: 100%;
      font-size: 10px;
      margin: 2px 0;
    }
    .meta-table td {
      padding: 1px 0;
      vertical-align: top;
    }
    
    /* Item Belanja */
    .item-block {
      margin: 3px 0;
    }
    .item-title {
      font-weight: bold;
      word-break: break-word;
      line-height: 1.2;
    }
    .item-row {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      margin-top: 1px;
    }
    
    /* Rangkuman Biaya */
    .summary-row {
      display: flex;
      justify-content: space-between;
      margin: 2px 0;
      font-size: 10px;
    }
    .total-main {
      font-size: 13px;
      font-weight: 900;
      margin: 3px 0;
    }
    
    /* Barcode Vector */
    .barcode-container {
      text-align: center;
      margin: 6px 0 3px 0;
    }
    .barcode-svg {
      width: 82%;
      max-width: 170px;
      height: 26px;
      margin: 0 auto;
      display: block;
    }
    .barcode-id {
      font-size: 9px;
      letter-spacing: 2px;
      margin-top: 2px;
    }
    
    /* Catatan Kaki */
    .footer-note {
      text-align: center;
      font-size: 9.5px;
      font-style: italic;
      white-space: pre-line;
      line-height: 1.3;
      margin-top: 4px;
      padding: 0 4px;
    }
  </style>
</head>
<body>
  <!-- Header Toko -->
  <div class="store-header">
    <div class="store-title uppercase">${STORE_PROFILE.name}</div>
    <div class="store-sub">${STORE_PROFILE.address}</div>
    <div class="store-sub">Telp/WA: ${STORE_PROFILE.phone}</div>
  </div>

  <div class="dashed-line"></div>

  <!-- Meta Info Transaksi -->
  <table class="meta-table">
    <tr>
      <td style="width: 38%;">No. Struk</td>
      <td style="width: 4%;">:</td>
      <td class="bold text-right">${transaction.id}</td>
    </tr>
    <tr>
      <td>Waktu</td>
      <td>:</td>
      <td class="text-right">${formatTanggal(transaction.date)}</td>
    </tr>
    <tr>
      <td>Kasir</td>
      <td>:</td>
      <td class="text-right">${transaction.cashierName || 'Kasir'}</td>
    </tr>
    <tr>
      <td>Status</td>
      <td>:</td>
      <td class="bold text-right">${transaction.status || 'SUKSES'}</td>
    </tr>
  </table>

  <div class="dashed-line"></div>

  <!-- Daftar Item -->
  <div class="items-list">
    ${itemsHtml}
  </div>

  <div class="dashed-line"></div>

  <!-- Rangkuman Pembayaran -->
  <div class="summary-row">
    <span>Total Kuantitas</span>
    <span>${totalItemCount} item</span>
  </div>
  <div class="summary-row total-main">
    <span>TOTAL AKHIR</span>
    <span>${formatRupiah(transaction.totalAmount)}</span>
  </div>
  <div class="summary-row">
    <span>Metode Bayar</span>
    <span class="bold uppercase">${transaction.paymentMethod || 'TUNAI'}</span>
  </div>
  <div class="summary-row">
    <span>Uang Diterima</span>
    <span>${formatRupiah(transaction.cashGiven || transaction.totalAmount)}</span>
  </div>
  <div class="summary-row bold">
    <span>Kembalian</span>
    <span>${formatRupiah(transaction.change || 0)}</span>
  </div>

  <div class="dashed-line"></div>

  <!-- Barcode Visual Vektor -->
  <div class="barcode-container">
    <svg class="barcode-svg" viewBox="0 0 160 30" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="2" height="30" fill="#000" />
      <rect x="4" y="0" width="1" height="30" fill="#000" />
      <rect x="7" y="0" width="3" height="30" fill="#000" />
      <rect x="12" y="0" width="1" height="30" fill="#000" />
      <rect x="15" y="0" width="2" height="30" fill="#000" />
      <rect x="19" y="0" width="4" height="30" fill="#000" />
      <rect x="25" y="0" width="1" height="30" fill="#000" />
      <rect x="28" y="0" width="2" height="30" fill="#000" />
      <rect x="32" y="0" width="3" height="30" fill="#000" />
      <rect x="37" y="0" width="1" height="30" fill="#000" />
      <rect x="40" y="0" width="4" height="30" fill="#000" />
      <rect x="46" y="0" width="2" height="30" fill="#000" />
      <rect x="50" y="0" width="1" height="30" fill="#000" />
      <rect x="53" y="0" width="3" height="30" fill="#000" />
      <rect x="58" y="0" width="2" height="30" fill="#000" />
      <rect x="62" y="0" width="4" height="30" fill="#000" />
      <rect x="68" y="0" width="1" height="30" fill="#000" />
      <rect x="71" y="0" width="2" height="30" fill="#000" />
      <rect x="75" y="0" width="3" height="30" fill="#000" />
      <rect x="80" y="0" width="1" height="30" fill="#000" />
      <rect x="83" y="0" width="4" height="30" fill="#000" />
      <rect x="89" y="0" width="2" height="30" fill="#000" />
      <rect x="93" y="0" width="1" height="30" fill="#000" />
      <rect x="96" y="0" width="3" height="30" fill="#000" />
      <rect x="101" y="0" width="2" height="30" fill="#000" />
      <rect x="105" y="0" width="4" height="30" fill="#000" />
      <rect x="111" y="0" width="1" height="30" fill="#000" />
      <rect x="114" y="0" width="3" height="30" fill="#000" />
      <rect x="119" y="0" width="2" height="30" fill="#000" />
      <rect x="123" y="0" width="1" height="30" fill="#000" />
      <rect x="126" y="0" width="4" height="30" fill="#000" />
      <rect x="132" y="0" width="2" height="30" fill="#000" />
      <rect x="136" y="0" width="1" height="30" fill="#000" />
      <rect x="139" y="0" width="3" height="30" fill="#000" />
      <rect x="144" y="0" width="2" height="30" fill="#000" />
      <rect x="148" y="0" width="4" height="30" fill="#000" />
      <rect x="154" y="0" width="2" height="30" fill="#000" />
      <rect x="158" y="0" width="2" height="30" fill="#000" />
    </svg>
    <div class="barcode-id">*${transaction.id}*</div>
  </div>

  <!-- Catatan Kaki -->
  <div class="footer-note">
    ${footerText}
  </div>
</body>
</html>`;
}

/**
 * Mencetak struk thermal kasir menggunakan iframe terisolasi.
 * Menghindari bug peramban yang menaruh struk di tengah kertas A4 atau memotongnya jadi 2 halaman.
 *
 * @param {object} transaction - Objek data transaksi kasir.
 * @param {object} [settings] - Pengaturan catatan kaki struk.
 * @param {'58mm' | '80mm'} [paperWidth='58mm'] - Ukuran lebar kertas printer kasir.
 */
export function printThermalReceipt(transaction, settings = {}, paperWidth = '58mm') {
  if (!transaction) return;

  // Hapus iframe cetak sebelumnya jika ada di dokumen
  const existingFrame = document.getElementById('receipt-print-isolated-frame');
  if (existingFrame) {
    existingFrame.remove();
  }

  // Buat iframe tersembunyi
  const iframe = document.createElement('iframe');
  iframe.id = 'receipt-print-isolated-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    // Fallback darurat jika iframe gagal diakses
    window.print();
    return;
  }

  doc.open();
  doc.write(generateReceiptHtml(transaction, settings, paperWidth));
  doc.close();

  // Berikan jeda sejenak agar iframe selesai merender seluruh DOM sebelum dialog print muncul
  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (err) {
      console.warn('Gagal memanggil print dari iframe, beralih ke print standar:', err);
      window.print();
    }
  }, 120);
}

