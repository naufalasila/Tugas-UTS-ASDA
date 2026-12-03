"use strict";

const Lab = (() => {
  class Gangguan extends Error {}

  function buatBank(catatAwal) {
    const registry = new Map();
    const alamat = new Map();
    let esbAktif = true;

    function publish(id, label, format, baca, ubah) {
      const endpoint = `bank/${id}/v1`;
      alamat.set(endpoint, baca);
      registry.set(id, { label, endpoint, format, ubah });
      catatAwal(`${label} → Registry`, `Publish: ${endpoint}; kontrak ringkasan v1.`);
    }

    // Tiap sistem lama sengaja memakai representasi dan satuan yang berbeda.
    const saldo = new Map([["N-01", "N-01|3500000"]]);
    const tagihan = new Map([["N-01", '{"tagihan_idr":450000}']]);
    const pinjaman = new Map([["N-01", 7200]]);
    publish("tabungan", "Saldo tabungan", "teks berpemisah |",
      (id) => saldo.get(id), (s) => Number(s.split("|")[1]));
    publish("kartu", "Tagihan kartu kredit", "JSON",
      (id) => tagihan.get(id), (s) => JSON.parse(s).tagihan_idr);
    publish("pinjaman", "Sisa pinjaman", "bilangan dalam ribuan rupiah",
      (id) => pinjaman.get(id), (n) => n * 1000);

    function minta(pilihan, nasabah, catat) {
      catat("Aplikasi bank → ESB", `Permintaan ${pilihan === "semua" ? "ringkasan nasabah" : pilihan} untuk ${nasabah}.`);
      if (!esbAktif) throw new Gangguan("ESB tidak aktif. Permintaan berhenti sebelum mencapai penyedia.");
      const tujuan = pilihan === "semua" ? [...registry.keys()] : [pilihan];
      catat("ESB · orkestrasi", `Susun hasil dari ${tujuan.length} layanan.`);
      const hasil = tujuan.map((id) => {
        const { label, endpoint, format, ubah } = registry.get(id);
        catat("ESB → Registry", `Find: ${label} terdaftar di ${endpoint}.`);
        const baca = alamat.get(endpoint);
        catat(`ESB → ${label}`, `Bind/invoke: panggil penyedia melalui ${endpoint}.`);
        const mentah = baca(nasabah);
        if (mentah === undefined) throw new Gangguan(`Nasabah tidak ditemukan di layanan ${id}.`);
        const data = { nasabah, layanan: id, jumlahRupiah: ubah(mentah) };
        catat(`${label} → ESB`, `Transformasi ${format}: ${mentah} → ${JSON.stringify(data)}`);
        return { label, data };
      });
      catat("ESB → Aplikasi bank", `Kirim ${hasil.length} entri dengan kontrak yang sama.`);
      return hasil;
    }

    return {
      minta,
      daftar(catat) {
        catat("Konsol administrasi → Registry", "Baca metadata kontrak, bukan data nasabah. Tidak melewati ESB.");
        return [...registry.values()].map(({ label, endpoint }) => ({ label, endpoint }));
      },
      get aktif() { return esbAktif; },
      atur(aktif) { esbAktif = aktif; }
    };
  }

  function buatToko(catatAwal) {
    const discovery = new Map();

    function panggil(dari, tujuan, operasi, arg, catat) {
      const layanan = discovery.get(tujuan);
      catat(`${dari} → Service Discovery`, layanan
        ? `Temukan instans ${tujuan} yang aktif.`
        : `Tidak ada instans ${tujuan} yang aktif.`);
      if (!layanan) throw new Gangguan(`Layanan ${tujuan.toLowerCase()} tidak tersedia. Keranjang tetap tersimpan; belum ada pembayaran atau pengiriman baru.`);
      catat(`${dari} → ${tujuan}`, operasi);
      return layanan[operasi](arg, catat);
    }

    const katalog = (() => {
      const produk = [
        { id: "buku", nama: "Buku catatan", harga: 25000 },
        { id: "pena", nama: "Pena", harga: 10000 }
      ];
      return {
        daftar: () => produk.map((p) => ({ ...p })),
        harga(id) {
          const item = produk.find((p) => p.id === id);
          if (!item) throw new Gangguan("Produk tidak ditemukan.");
          return { ...item };
        }
      };
    })();

    const pembayaran = (() => {
      const transaksi = [];
      return { tagih(total) {
        const bukti = `BYR-${transaksi.length + 1}`;
        transaksi.push({ bukti, total });
        return bukti;
      } };
    })();

    const pengiriman = (() => {
      const kiriman = [];
      return { siapkan({ bukti, isi }) {
        const resi = `KRM-${kiriman.length + 1}`;
        kiriman.push({ resi, bukti, isi });
        return resi;
      } };
    })();

    const keranjang = (() => {
      const isi = new Map();
      const baca = () => [...isi.values()].map((item) => ({ ...item }));
      return {
        lihat: baca,
        tambah(id, catat) {
          const produk = panggil("Keranjang", "Katalog", "harga", id, catat);
          isi.set(id, { ...produk, jumlah: (isi.get(id)?.jumlah ?? 0) + 1 });
          catat("Keranjang", `Simpan ${produk.nama} di data milik keranjang.`);
          return baca();
        },
        checkout(_, catat) {
          if (!isi.size) throw new Gangguan("Keranjang kosong. Buka katalog dan tambahkan barang terlebih dahulu.");
          const barang = baca();
          const total = barang.reduce((n, p) => n + p.jumlah * p.harga, 0);
          const bukti = panggil("Keranjang", "Pembayaran", "tagih", total, catat);
          catat("Pembayaran → Keranjang", `Pembayaran tercatat: ${bukti}.`);
          const resi = panggil("Keranjang", "Pengiriman", "siapkan", { bukti, isi: barang }, catat);
          catat("Pengiriman → Keranjang", `Kiriman tercatat: ${resi}.`);
          isi.clear();
          catat("Keranjang", "Kosongkan keranjang setelah pesanan berhasil.");
          return { total, bukti, resi };
        }
      };
    })();

    for (const [nama, api] of Object.entries({ Katalog: katalog, Keranjang: keranjang, Pembayaran: pembayaran, Pengiriman: pengiriman })) {
      discovery.set(nama, api);
      catatAwal(`${nama} → Service Discovery`, "Daftarkan instans aktif.");
    }
    return {
      minta(tujuan, operasi, arg, catat) {
        catat("Pelanggan → API Gateway", `${tujuan} / ${operasi}`);
        const hasil = panggil("API Gateway", tujuan, operasi, arg, catat);
        catat("API Gateway → Pelanggan", `Teruskan respons layanan ${tujuan.toLowerCase()}.`);
        return hasil;
      },
      get aktif() { return discovery.has("Pembayaran"); },
      atur(aktif) {
        if (aktif) discovery.set("Pembayaran", pembayaran);
        else discovery.delete("Pembayaran");
      }
    };
  }

  return { buatBank, buatToko, Gangguan };
})();
