# Draft update progres Data Science ke tim

Teman-teman, aku sudah review PRD versi 1.4 dan mulai menyusun implementasi bagian Data Science berdasarkan scope terbaru. Dari pengecekan, use case DS di PRD masih mencakup ranking produk terlaris, ABC analysis, moving average penjualan 7/14 hari, prediksi stok habis, saran restok, forecasting 7 hari, pola hari/jam ramai, deteksi anomali, dan market basket jika data transaksinya mencukupi.

Untuk progres teknis, aku sudah menyiapkan pipeline Python yang bisa dijalankan ulang, EDA dan validasi dataset, ranking produk berdasarkan unit dan pendapatan, ABC analysis, moving average, pola penjualan per hari, deteksi anomali, serta backtesting forecasting menggunakan seasonal naive, moving average, dan ETS. Aku juga sudah menyiapkan generator data dummy terpisah yang stoknya konsisten, notebook, unit test, dokumentasi metode, serta draft kontrak integrasi untuk Backend.

Catatan dari dataset saat ini: seluruh baris berstatus sintetis (sesuai kebutuhan development di PRD), tetapi masih ada 40 baris yang jumlah terjualnya melebihi stok sebelum penjualan. Dataset juga belum memiliki stok terkini, lead time pemasok, safety stock, jam transaksi, dan transaction_id. Jadi, rekomendasi restok operasional, pola jam ramai, dan market basket belum bisa divalidasi/dikerjakan penuh dari CSV yang tersedia.

Untuk integrasi, aku butuh koordinasi Backend mengenai view read-only penjualan dan stok, mapping product_id dummy ke UUID produk di database, definisi field tambahan `product_insights`, dan penyelarasan timezone karena PRD menetapkan WIB sementara contoh SQL masih memakai Asia/Makassar. Penulisan ke database, endpoint live, dan scheduler belum dilakukan karena akses/kontrak Backend belum tersedia.

Aku sudah siapkan paket kerja DS dan draft project plan berdasarkan D-01 sampai D-12 di PRD. Nanti project plan akan aku sesuaikan lagi ke template tim setelah formatnya tersedia.
