# Daftar Verifikasi Data — WAJIB sebelum produksi

Data stasiun saat ini cukup untuk membangun & menguji logika (MVP/proof-of-concept),
tapi **belum siap produksi**. Berikut yang perlu diverifikasi/dilengkapi.

## ⚠️ Akurasi koordinat

- [ ] Verifikasi ulang **semua** koordinat `lat`/`lng` di `stations.json` terhadap
      sumber tepercaya (OpenStreetMap, survei GPS langsung di peron, atau data KAI).
      Koordinat saat ini berasal dari ingatan data publik dan **bisa meleset
      puluhan–ratusan meter** untuk sebagian stasiun.
- [ ] Khusus verifikasi cermat untuk stasiun interchange besar (Manggarai/MRI,
      Tanah Abang/THB, Duri/DRN, Jatinegara/JNG) karena banyak jalur bergantung padanya.

## 🧩 Kelengkapan jalur

- [ ] **Jalur Rangkasbitung** belum lengkap di segmen Tanah Abang–Duri.
      Stasiun master `KAW` (Karet), `SUDB` (BNI City), `PDKL` (Sudirman) sudah
      ada di `stations.json` tetapi **belum dipakai jalur manapun**
      (terdeteksi oleh script validasi). Rangkai urutan yang benar.
- [ ] **Jalur Nambo** (`nambo`) baru sampai Citayam (CTA). Tambahkan stasiun
      cabang Nambo: Pondok Rajeg, Cibinong, Nambo (koordinat belum ada).
- [ ] **Jalur Cikarang** (`cikarang_full`) disederhanakan menjadi Manggarai→Cikarang
      via Jatinegara. Jalur asli berbentuk loop (via Pasar Senen / Kemayoran).
      Tentukan apakah perlu memodelkan loop penuh atau cukup per-arah.
- [ ] Periksa apakah ada stasiun baru yang belum tercantum (jaringan KRL
      kadang menambah stasiun).

## 🔢 Konsistensi kode stasiun

- [ ] Samakan kode stasiun (`id`) dengan **kode resmi KAI** bila memungkinkan.
      Beberapa kode di file ini perkiraan (mis. `TEBE`, `PSING`, `BKST`).
- [ ] Pastikan tidak ada bentrok kode di masa depan saat menambah jalur baru.

## ✅ Cara menjalankan ulang validasi otomatis

Dari folder `fe/src/data`:

```bash
node validate.mjs
```

Script ini mengecek: duplikat id, referensi stasiun yang hilang, dan
stasiun master yang tidak terpakai.
