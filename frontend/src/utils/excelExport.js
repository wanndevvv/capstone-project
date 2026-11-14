/**
 * Utilitas Ekspor Data ke Microsoft Excel (.xls) dengan Styling Tabel Berwarna,
 * Header Resmi Toko, Border Rapi, dan Format Rupiah Otomatis.
 *
 * Menghasilkan dokumen Spreadsheet HTML/XML yang dibuka langsung oleh
 * Microsoft Excel, WPS Office, Apple Numbers, dan Google Sheets dengan
 * tampilan warna latar (header navy, striping selang-seling, badge status).
 */

import { STORE_PROFILE } from '../data/mockData';

/**
 * Mengekspor data ke file Excel berformat rapi dan berwarna.
 *
 * @param {Object} options
 * @param {string} options.filename - Nama file tanpa ekstensi (contoh: 'laporan-keuangan-azizah')
 * @param {string} options.title - Judul utama dokumen laporan
 * @param {string} [options.subtitle] - Subjudul atau periode laporan
 * @param {Array<{ label: string, value: string }>} [options.metadata] - Informasi PIC, tanggal, toko
 * @param {Array<{ label: string, value: string, badge?: 'success'|'info'|'warning'|'danger' }>} [options.summaryCards] - Kartu ringkasan metrik
 * @param {Array<{ key: string, label: string, align?: 'left'|'center'|'right', width?: number, isBadge?: boolean }>} options.columns - Definisi kolom tabel
 * @param {Array<Object>} options.rows - Data baris yang akan ditampilkan
 * @param {Object} [options.totals] - Baris total di akhir tabel (opsional)
 */
export function exportToExcelTable({
  filename = 'laporan-frozen-food-azizah',
  title = 'LAPORAN OPERASIONAL & KEUANGAN',
  subtitle = 'Toko Frozen Food Azizah - Lupak Dalam, Kapuas Kuala',
  metadata = [],
  summaryCards = [],
  columns = [],
  rows = [],
  totals = null,
}) {
  if (!rows || rows.length === 0) {
    console.warn('Ekspor Excel dibatalkan: tidak ada data.');
    return false;
  }

  const exportDate = new Date().toLocaleString('id-ID', {
    dateStyle: 'full',
    timeStyle: 'short',
  });

  // Default metadata
  const metaItems = [
    { label: 'Unit Usaha', value: STORE_PROFILE.name },
    { label: 'Lokasi Gerai', value: STORE_PROFILE.address },
    { label: 'Waktu Cetak', value: exportDate },
    ...metadata,
  ];

  // Template HTML Excel dengan styling CSS murni yang didukung Microsoft Excel
  let html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Laporan Toko Azizah</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body {
          font-family: 'Segoe UI', Calibri, Arial, sans-serif;
          color: #0f172a;
          background-color: #ffffff;
        }
        .header-title {
          background-color: #1e3a8a;
          color: #ffffff;
          font-size: 15pt;
          font-weight: bold;
          text-align: left;
          padding: 12px 14px;
        }
        .header-subtitle {
          background-color: #2563eb;
          color: #ffffff;
          font-size: 10pt;
          font-weight: normal;
          padding: 6px 14px;
        }
        .meta-table {
          margin-top: 10px;
          margin-bottom: 12px;
          border-collapse: collapse;
        }
        .meta-label {
          font-size: 9pt;
          font-weight: bold;
          color: #475569;
          background-color: #f1f5f9;
          padding: 4px 10px;
          border: 1px solid #e2e8f0;
        }
        .meta-value {
          font-size: 9pt;
          color: #0f172a;
          padding: 4px 10px;
          border: 1px solid #e2e8f0;
        }
        .summary-box {
          margin-top: 8px;
          margin-bottom: 14px;
          border-collapse: collapse;
        }
        .summary-card-header {
          background-color: #e0f2fe;
          color: #0369a1;
          font-size: 9pt;
          font-weight: bold;
          padding: 6px 10px;
          border: 1px solid #bae6fd;
        }
        .summary-card-val {
          background-color: #f8fafc;
          color: #0f172a;
          font-size: 11pt;
          font-weight: bold;
          padding: 6px 10px;
          border: 1px solid #bae6fd;
        }
        table.data-table {
          border-collapse: collapse;
          width: 100%;
          margin-top: 8px;
        }
        table.data-table th {
          background-color: #1e40af;
          color: #ffffff;
          font-weight: bold;
          font-size: 10pt;
          padding: 10px 12px;
          border: 1px solid #1d4ed8;
          text-align: left;
        }
        table.data-table td {
          font-size: 9.5pt;
          padding: 8px 12px;
          border: 1px solid #cbd5e1;
          color: #1e293b;
        }
        .row-even {
          background-color: #f8fafc;
        }
        .row-odd {
          background-color: #ffffff;
        }
        .align-left { text-align: left; }
        .align-center { text-align: center; }
        .align-right { text-align: right; }
        .badge-success {
          background-color: #dcfce7;
          color: #15803d;
          font-weight: bold;
          padding: 3px 8px;
          border-radius: 4px;
          text-align: center;
        }
        .badge-danger {
          background-color: #ffe4e6;
          color: #be123c;
          font-weight: bold;
          padding: 3px 8px;
          border-radius: 4px;
          text-align: center;
        }
        .badge-warning {
          background-color: #fef3c7;
          color: #b45309;
          font-weight: bold;
          padding: 3px 8px;
          border-radius: 4px;
          text-align: center;
        }
        .badge-info {
          background-color: #e0f2fe;
          color: #0369a1;
          font-weight: bold;
          padding: 3px 8px;
          border-radius: 4px;
          text-align: center;
        }
        .total-row td {
          background-color: #eff6ff;
          font-weight: bold;
          font-size: 10pt;
          color: #1e3a8a;
          border-top: 2px solid #2563eb;
          border-bottom: 2px solid #2563eb;
          padding: 10px 12px;
        }
        .footer-note {
          font-size: 8.5pt;
          color: #64748b;
          font-style: italic;
          margin-top: 14px;
        }
      </style>
    </head>
    <body>
  `;

  // 1. Header Resmi Toko
  html += `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 10px;">
      <tr>
        <td colspan="${columns.length}" class="header-title">${title}</td>
      </tr>
      <tr>
        <td colspan="${columns.length}" class="header-subtitle">${subtitle}</td>
      </tr>
    </table>
  `;

  // 2. Metadata Laporan (PIC, Tanggal, dll)
  if (metaItems.length > 0) {
    html += `<table class="meta-table" cellpadding="0" cellspacing="0">`;
    metaItems.forEach((item) => {
      html += `
        <tr>
          <td class="meta-label">${item.label}</td>
          <td class="meta-value">${item.value}</td>
        </tr>
      `;
    });
    html += `</table>`;
  }

  // 3. Kartu Ringkasan Metrik jika ada
  if (summaryCards.length > 0) {
    html += `<table class="summary-box" cellpadding="0" cellspacing="0" style="margin-bottom: 15px;"><tr>`;
    summaryCards.forEach((c) => {
      html += `
        <td style="padding-right: 10px; vertical-align: top;">
          <table cellpadding="0" cellspacing="0" style="border-collapse: collapse; min-width: 140px;">
            <tr><td class="summary-card-header">${c.label}</td></tr>
            <tr><td class="summary-card-val">${c.value}</td></tr>
          </table>
        </td>
      `;
    });
    html += `</tr></table>`;
  }

  // 4. Tabel Rinci Data
  html += `<table class="data-table" cellpadding="0" cellspacing="0">`;

  // Header Kolom Tabel
  html += `<thead><tr>`;
  columns.forEach((col) => {
    const alignClass = col.align === 'right' ? 'align-right' : col.align === 'center' ? 'align-center' : 'align-left';
    html += `<th class="${alignClass}">${col.label}</th>`;
  });
  html += `</tr></thead>`;

  // Baris Data
  html += `<tbody>`;
  rows.forEach((row, idx) => {
    const rowClass = idx % 2 === 0 ? 'row-even' : 'row-odd';
    html += `<tr class="${rowClass}">`;
    columns.forEach((col) => {
      let val = row[col.key];
      if (val === null || val === undefined) val = '-';

      const alignClass = col.align === 'right' ? 'align-right' : col.align === 'center' ? 'align-center' : 'align-left';

      // Cek apakah kolom adalah badge status
      if (col.isBadge) {
        let badgeStyle = 'badge-info';
        const strVal = String(val).toLowerCase();
        if (strVal.includes('lunas') || strVal.includes('sukses') || strVal.includes('aman') || strVal.includes('aktif') || strVal.includes('masuk')) {
          badgeStyle = 'badge-success';
        } else if (strVal.includes('batal') || strVal.includes('rusak') || strVal.includes('habis') || strVal.includes('keluar')) {
          badgeStyle = 'badge-danger';
        } else if (strVal.includes('menipis') || strVal.includes('pending') || strVal.includes('koreksi')) {
          badgeStyle = 'badge-warning';
        }
        html += `<td class="${alignClass}"><span class="${badgeStyle}">${val}</span></td>`;
      } else {
        html += `<td class="${alignClass}">${val}</td>`;
      }
    });
    html += `</tr>`;
  });

  // Baris Total (jika disediakan)
  if (totals) {
    html += `<tr class="total-row">`;
    columns.forEach((col, idx) => {
      const alignClass = col.align === 'right' ? 'align-right' : col.align === 'center' ? 'align-center' : 'align-left';
      if (idx === 0) {
        html += `<td class="align-left">TOTAL / RINGKASAN</td>`;
      } else if (totals[col.key] !== undefined) {
        html += `<td class="${alignClass}">${totals[col.key]}</td>`;
      } else {
        html += `<td></td>`;
      }
    });
    html += `</tr>`;
  }

  html += `</tbody></table>`;

  // 5. Catatan Footer Dokumen
  html += `
    <div class="footer-note">
      Dokumen ini digenerate secara otomatis oleh Sistem Kasir & Manajemen Toko Frozen Food Azizah.<br/>
      Kerahasiaan data transaksi dilindungi untuk keperluan internal manajemen.
    </div>
    </body>
    </html>
  `;

  // Download sebagai file .xls yang didukung secara resmi oleh Excel
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const finalFilename = filename.endsWith('.xls') ? filename : `${filename}.xls`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', finalFilename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

