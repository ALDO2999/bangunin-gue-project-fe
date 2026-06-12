# Data Stasiun KRL — "Bangunin Gue"

Data ini di-*bundle* langsung ke dalam aplikasi agar bekerja **100% offline**.
Tidak ada panggilan jaringan untuk mengambil data stasiun/jalur.

## Struktur

Data dipisah menjadi dua file untuk menghindari duplikasi:

### `stations.json` — master daftar stasiun (unik)

Setiap stasiun muncul **sekali saja** di sini, walaupun dilewati banyak jalur
(contoh: Manggarai dilewati banyak Commuter Line). Berisi koordinat GPS.

```jsonc
{
  "id": "MRI",            // kode stasiun resmi (singkatan KAI), unik
  "name": "Manggarai",    // nama tampil
  "lat": -6.20966,        // lintang (latitude)
  "lng": 106.85028        // bujur (longitude)
}
```

### `lines.json` — daftar jalur & urutan stasiun

Setiap jalur hanya menyimpan **urutan `station_id`** (mengacu ke `stations.json`).
Urutan dalam array = urutan fisik stasiun di jalur. Index array dipakai untuk
fitur "bangunkan N stasiun sebelum tujuan".

```jsonc
{
  "id": "bogor",                       // id internal jalur
  "name": "Commuter Line Bogor",       // nama tampil
  "color": "#E5002B",                  // warna identitas jalur (opsional, untuk UI)
  "stations": ["JAKK", "JAYA", ...]    // urutan kode stasiun dari ujung ke ujung
}
```

## Cara logika app memakai data ini

- **Mode jarak (km):** hitung Haversine dari posisi GPS ke koordinat stasiun tujuan.
- **Mode N stasiun sebelum:** ambil index stasiun tujuan di `line.stations`,
  alarm berbunyi saat pengguna terdeteksi mendekati stasiun pada index
  `(indexTujuan - N)`. Arah perjalanan ditentukan dari tren jarak ke tujuan
  yang mengecil.

## Sumber & catatan akurasi koordinat

- Koordinat diambil dari OpenStreetMap / data publik dan **dibulatkan ~5 desimal**
  (presisi ~1 meter — jauh lebih dari cukup untuk membangunkan penumpang).
- Untuk tujuan "membangunkan", selisih puluhan–ratusan meter tidak berpengaruh
  karena pengguna mengatur buffer sendiri (mis. 5 km / 2 stasiun).
- **PENTING:** koordinat di file ini perlu diverifikasi ulang sebelum rilis
  produksi. Lihat `_TODO_VERIFY.md` untuk daftar yang perlu dicek.

## Cakupan saat ini (MVP)

- KRL Jabodetabek: Bogor, Cikarang, Rangkasbitung, Tangerang, Tanjung Priok
- KRL Yogyakarta–Solo (Yogya Line)
