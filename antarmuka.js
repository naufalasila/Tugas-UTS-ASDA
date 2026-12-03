"use strict";

(() => {
  const el = (id) => document.getElementById(id);
  const rupiah = new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0
  });
  const uang = (nilai) => rupiah.format(nilai);
  const baru = (tag, teks) => {
    const node = document.createElement(tag);
    node.textContent = teks;
    return node;
  };
  function awal(pesan) {
    return { judul: "Siap dicoba", pesan, baris: [], jejak: [], kejadian: "Pendaftaran awal" };
  }
  const sesi = {
    bank: awal("Kirim permintaan ringkasan atau periksa kontrak di registry."),
    toko: awal("Buka katalog untuk melihat barang yang dapat ditambahkan.")
  };
  const bank = Lab.buatBank((...langkah) => sesi.bank.jejak.push(langkah));
  const toko = Lab.buatToko((...langkah) => sesi.toko.jejak.push(langkah));
  let mode = "bank";

  function kondisi(model, id, tombol, nama) {
    el(id).textContent = model.aktif ? "Aktif" : "Tidak aktif";
    el(id).classList.toggle("off", !model.aktif);
    el(tombol).textContent = `${model.aktif ? "Matikan" : "Pulihkan"} ${nama}`;
  }
  function tampil() {
    for (const id of ["bank", "toko"]) {
      el(id).hidden = mode !== id;
      el(`mode-${id}`).setAttribute("aria-pressed", String(mode === id));
    }
    kondisi(bank, "status-bus", "ubah-bus", "ESB");
    kondisi(toko, "status-bayar", "ubah-bayar", "pembayaran");
    const { judul, pesan, baris = [], jejak, kejadian, gagal } = sesi[mode];
    el("judul-hasil").textContent = judul;
    el("judul-hasil").parentElement.classList.toggle("failed", Boolean(gagal));
    el("hasil").replaceChildren(baru("p", pesan));
    for (const [label, nilai, produk] of baris) {
      const row = baru("div", "");
      row.className = "row";
      row.append(baru("span", label), baru("strong", nilai));
      if (produk) {
        const btn = baru("button", `Tambah ${label.toLowerCase()}`);
        btn.addEventListener("click", () => tambah(produk));
        row.append(btn);
      }
      el("hasil").append(row);
    }
    el("keterangan-jejak").textContent = `${kejadian} · ${jejak.length} langkah`;
    el("jejak").replaceChildren(...jejak.map(([arah, isi]) => {
      const li = baru("li", "");
      li.append(baru("strong", arah), baru("small", isi));
      return li;
    }));
  }

  function jalankan(kejadian, aksi) {
    const jejak = [];
    const catat = (arah, isi) => jejak.push([arah, isi]);
    let hasil;
    try {
      hasil = aksi(catat);
    } catch (e) {
      if (!(e instanceof Lab.Gangguan)) throw e;
      catat("Permintaan berhenti", e.message);
      hasil = { judul: "Permintaan gagal", pesan: e.message, gagal: true };
    }
    sesi[mode] = { ...hasil, jejak, kejadian };
    tampil();
  }

  el("kirim").onclick = () => jalankan("Permintaan nasabah", (catat) => {
    const hasil = bank.minta(el("operasi").value, "N-01", catat);
    return { judul: "Data nasabah diterima", pesan: "Nilai sudah dalam rupiah. Saldo, tagihan, dan sisa pinjaman disajikan terpisah.",
      baris: hasil.map(({ label, data }) => [label, uang(data.jumlahRupiah)]) };
  });
  el("registry").onclick = () => jalankan("Inspeksi registry", (catat) => ({
    judul: "Kontrak ringkasan v1", pesan: "Masukan: identitas nasabah. Keluaran: nasabah, layanan, jumlahRupiah. Alamat di bawah adalah alamat logis, bukan URL jaringan.",
    baris: bank.daftar(catat).map(({ label, endpoint }) => [label, endpoint])
  }));
  el("katalog").onclick = () => jalankan("Buka katalog", (catat) => ({
    judul: "Katalog produk", pesan: "Harga berasal dari layanan katalog.",
    baris: toko.minta("Katalog", "daftar", null, catat).map((p) => [p.nama, uang(p.harga), p.id])
  }));
  function isiKeranjang(barang, judul) {
    return { judul, pesan: barang.length ? "Harga baris adalah harga satuan dikalikan jumlah barang." : "Belum ada barang.",
      baris: barang.map((p) => [`${p.nama} × ${p.jumlah}`, uang(p.harga * p.jumlah)]) };
  }
  function tambah(id) {
    jalankan("Tambah barang", (catat) => isiKeranjang(toko.minta("Keranjang", "tambah", id, catat), "Barang ditambahkan"));
  }
  el("keranjang").onclick = () => jalankan("Lihat keranjang", (catat) =>
    isiKeranjang(toko.minta("Keranjang", "lihat", null, catat), "Isi keranjang"));
  el("bayar").onclick = () => jalankan("Bayar dan kirim", (catat) => {
    const { bukti, resi, total } = toko.minta("Keranjang", "checkout", null, catat);
    return { judul: "Pesanan diproses", pesan: "Pembayaran berhasil dan paket siap dikirim.",
      baris: [["Total dibayar", uang(total)], ["Bukti pembayaran", bukti], ["Resi pengiriman", resi]] };
  });
  el("ubah-bus").onclick = () => jalankan("Perubahan kondisi ESB", (catat) => {
    bank.atur(!bank.aktif);
    catat("Operator → ESB", bank.aktif ? "Aktifkan kembali bus." : "Hentikan bus. Penyedia tetap aktif.");
    return { judul: bank.aktif ? "ESB dipulihkan" : "ESB dimatikan", pesan: "Kirim ulang permintaan untuk mengamati dampaknya." };
  });
  el("ubah-bayar").onclick = () => jalankan("Perubahan kondisi pembayaran", (catat) => {
    toko.atur(!toko.aktif);
    catat("Pembayaran → Service Discovery", toko.aktif ? "Daftarkan kembali instans." : "Hapus instans dari daftar aktif.");
    return { judul: toko.aktif ? "Pembayaran dipulihkan" : "Pembayaran dimatikan", pesan: "Bandingkan hasil saat membuka katalog dan membayar keranjang berisi barang." };
  });
  for (const id of ["bank", "toko"]) {
    el(`mode-${id}`).onclick = () => { mode = id; tampil(); };
  }
  tampil();
})();
