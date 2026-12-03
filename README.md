# Praktikum 07 — SOA dan Microservices

**Mulai:** klik dua kali **`index.html`** di folder ini. Gunakan peramban modern dengan JavaScript aktif. Tidak perlu internet, server, akun, atau instalasi. Simpan `index.html`, `gaya.css`, `layanan.js`, dan `antarmuka.js` dalam satu folder. Muat ulang halaman untuk mengembalikan seluruh data ke kondisi awal.

## Dua percobaan untuk presentasi

| Langkah | Tindakan | Amati respons dan jejak panggilan |
|---|---|---|
| 1. Bank normal | Pilih **Bank · SOA**, lalu **Kirim permintaan** dengan pilihan ringkasan. | ESB mencari tiga penyedia dan menggabungkan hasilnya. Pada pinjaman, masukan `7200` dalam ribuan rupiah menjadi Rp7.200.000. Saldo tabungan bukan nilai yang boleh langsung dijumlahkan dengan utang. |
| 2. Uji jalur tunggal | Pilih **Saldo tabungan**, lalu kirim lagi. Klik **Lihat registry**. | Kali ini ESB hanya memanggil tabungan. Registry memuat alamat dan versi kontrak; registry tidak mengembalikan saldo. |
| 3. Bank terganggu | Klik **Matikan ESB**. Kirim permintaan saldo, lalu ringkasan. | Keduanya gagal sebelum penyedia dipanggil. Metadata registry masih dapat dibaca melalui konsol administrasi. Klik **Pulihkan ESB** dan kirim ulang; data kembali tersedia. |
| 4. Toko normal | Pilih **Toko · Microservices** → **Buka katalog** → **Tambah buku catatan** → **Bayar & kirim**. | Keranjang memanggil pembayaran, lalu pengiriman. Muncul total, bukti `BYR-1`, dan resi `KRM-1`. **Lihat keranjang** kini menunjukkan keranjang kosong. |
| 5. Toko terganggu | Tambahkan satu pena melalui katalog. Klik **Matikan pembayaran**, lalu **Bayar & kirim**. Buka kembali katalog dan lihat keranjang. | Checkout berhenti ketika pencarian instans pembayaran gagal; tidak ada panggilan ke pengiriman. Katalog masih bisa dibaca dan pena tetap ada di keranjang. |
| 6. Pulihkan dan ulangi | Klik **Pulihkan pembayaran**, lalu **Bayar & kirim** tanpa menambahkan pena lagi. | Pesanan pena berhasil dengan bukti `BYR-2` dan resi `KRM-2`. Nomor ini berlaku jika langkah di atas diikuti dari awal; percobaan gagal tidak membuat transaksi atau kiriman. |

Panel **Jejak panggilan** menampilkan langkah yang benar-benar dilalui oleh aksi terakhir pada studi kasus yang sedang dibuka. Pergantian studi kasus tidak menghapus data. Tombol pemulihan hanya mengaktifkan komponen; permintaan yang gagal harus dikirim ulang.

## Analisis modul

Sumber: bahan kuliah *Pertemuan 07 Service Oriented dan Microservices Architecture*, khususnya catatan slide 2–19. Sasaran C4 pada slide 2 adalah **menganalisis**: mahasiswa perlu menjelaskan *mengapa* satu permintaan gagal dan yang lain berhasil, lalu menggunakan bukti itu untuk mempertimbangkan pilihan arsitektur.

**Dari monolit ke layanan (slide 3–6).** Satu unit aplikasi mudah dijalankan ketika kebutuhan masih sederhana. Pemisahan mulai berguna ketika perubahan satu fungsi mengganggu fungsi lain atau ketika hanya satu bagian membutuhkan kapasitas tambahan. Ukuran aplikasi saja tidak cukup untuk membenarkan pemisahan.

**SOA bank (slide 7–11).** Masalah bank adalah menyatukan sistem yang telanjur berbeda, bukan mengganti ketiganya sekaligus. Dalam contoh SOA klasik ini, penyedia mendaftarkan layanan (*publish*); ESB sebagai konsumen mencari alamat (*find*), lalu mengikat dan memanggil penyedia (*bind/invoke*). Enterprise Service Bus (ESB) memilih tujuan, mengubah format, dan menyusun ringkasan. Misalnya, aplikasi tidak perlu mengetahui bahwa sistem pinjaman menyimpan angka dalam ribuan rupiah. Harga dari kemudahan itu terlihat ketika ESB mati: yang hilang adalah **jalur akses bersama**, bukan data pada ketiga penyedia. ESB merupakan pilihan desain pada kasus ini, bukan syarat semua SOA.

**Microservices toko (slide 12–16).** Batas layanan mengikuti pekerjaan bisnis, bukan lapisan tampilan, logika, dan data. Katalog memiliki produk dan harga; keranjang memiliki isi belanja; pembayaran mencatat transaksi; pengiriman menyimpan kiriman. API gateway meneruskan permintaan dari pelanggan. *Service discovery* menjawab pertanyaan berbeda: instans layanan mana yang aktif dan dapat dipanggil? Aturan “bayar dahulu, baru kirim” dijalankan oleh keranjang, bukan oleh gateway. Akibatnya bisa diamati: membuka katalog tidak melewati pembayaran, sedangkan checkout tetap bergantung padanya. Ini contoh isolasi **sebagian** kegagalan, bukan jaminan semua fitur selalu tersedia. Gateway tunggal pun dapat menjadi titik kegagalan bersama bagi klien.

| Dimensi (slide 15–19) | SOA klasik pada bank | Microservices pada toko |
|---|---|---|
| Granularitas dan penggunaan ulang | Kontrak ringkasan menyembunyikan detail beberapa sistem agar aplikasi lain dapat memakainya kembali. | Setiap layanan menangani kapabilitas yang lebih sempit, seperti penagihan atau pengiriman. |
| Ketergantungan (*coupling*) | Kontrak mengurangi ketergantungan terhadap format lama, tetapi semua permintaan nasabah melewati ESB. | Layanan tidak membaca penyimpanan milik layanan lain. Checkout tetap bergantung pada kontrak pembayaran dan pengiriman. |
| Penskalaan dan rilis | Perubahan integrasi dikelola di ESB; kapasitas bus perlu diperhatikan jika semua kanal mengandalkannya. | Dalam penerapan terdistribusi, katalog yang sibuk dapat ditambah kapasitasnya atau dirilis terpisah selama kontraknya tetap kompatibel. |
| Biaya operasi | Aturan integrasi mudah ditelusuri di satu tempat, tetapi bus perlu dipantau dan dilindungi dari kegagalan. | Tim harus melacak satu permintaan lintas layanan dan menangani kegagalan sebagian serta konsistensi data. |

**Keputusan desain (slide 17–19).** Untuk bank dengan sistem lama yang masih berguna, kontrak bersama dan transformasi terpusat menjawab masalah integrasi secara langsung. Untuk toko dengan tim berbeda dan beban katalog yang tumbuh sendiri, rilis dan penskalaan per layanan dapat membenarkan biaya operasinya. Jika toko baru dikelola satu tim kecil tanpa kebutuhan itu, monolit modular juga layak dipilih. Keputusan bergantung pada kebutuhan, bukan pada arsitektur mana yang lebih baru.

**Pertanyaan diskusi:** Pada langkah 3, bukti apa yang membedakan ESB mati dari tiga penyedia mati? Pada langkah 5, tunjukkan panggilan terakhir yang berhasil dan panggilan yang tidak pernah terjadi. Jika fitur katalog ikut gagal, ketergantungan bersama apa yang sebaiknya diperiksa?

## Batas model dan berkas

Semua komponen berjalan sebagai fungsi JavaScript dalam **satu proses halaman**. Registry dan discovery memakai peta di memori; alamat layanan adalah nama logis. Jejak menunjukkan urutan panggilan, bukan paket HTTP atau pengukuran waktu. Tidak ada basis data fisik, transaksi uang, replikasi, ataupun deployment terpisah. Gangguan pembayaran disimulasikan sebelum penagihan; kegagalan setelah uang terdebit, retry jaringan, dan kompensasi tidak dimodelkan. Manfaat penskalaan dan rilis mandiri dibahas sebagai konsekuensi desain, **bukan hasil pengukuran**.

| Berkas | Isi |
|---|---|
| `index.html` | Halaman masuk, kontrol percobaan, dan pertanyaan diskusi |
| `gaya.css` | Tata letak untuk layar komputer dan ponsel |
| `layanan.js` | Model bank dan toko, data fiktif, pencarian layanan, serta gangguan |
| `antarmuka.js` | Penghubung tombol dengan model, hasil operasi, dan jejak panggilan |
| `README.md` | Petunjuk, skenario praktikum, dan analisis modul |
