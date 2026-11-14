/**
 * Utilitas untuk mengekspor data ke berkas CSV yang kompatibel dengan Microsoft Excel dan Google Sheets.
 * Menggunakan byte-order mark (BOM) UTF-8 agar karakter bahasa Indonesia terbaca sempurna di Windows Excel.
 *
 * @param {string} filename - Nama berkas hasil ekspor (contoh: 'riwayat-transaksi-azizah.csv')
 * @param {Array<Object>} rows - Daftar data yang akan diekspor
 * @param {Array<{ key: string, label: string, formatter?: Function }>} columns - Definisi kolom dan label header
 */
export function exportToCsv(filename, rows, columns) {
  if (!rows || !rows.length) {
    console.warn('Ekspor CSV dibatalkan: tidak ada data.');
    return false;
  }

  // Buat baris header
  const headerLine = columns
    .map((col) => `"${col.label.replace(/"/g, '""')}"`)
    .join(',');

  // Buat baris data
  const dataLines = rows.map((row) =>
    columns
      .map((col) => {
        let val = row[col.key];
        if (col.formatter && typeof col.formatter === 'function') {
          val = col.formatter(val, row);
        }
        const strVal = val === null || val === undefined ? '' : String(val);
        return `"${strVal.replace(/"/g, '""')}"`;
      })
      .join(',')
  );

  // Tambahkan UTF-8 BOM (\uFEFF) untuk kompatibilitas Excel
  const csvContent = '\uFEFF' + [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

