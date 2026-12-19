# Web Interaktif — Kompleksitas Komputasi

Situs statis (HTML + CSS + JavaScript murni, tanpa instalasi atau *build*) untuk mata kuliah Bahasa Formal dan Automata.

## Struktur folder

```
web-kompleksitas/
├── index.html        ← halaman utama
├── css/style.css     ← tampilan (tema gelap/terang)
├── js/config.js      ← ⚙️ UBAH DI SINI: link YouTube, nama, NIM, dosen
├── js/main.js        ← semua simulasi interaktif
└── video/            ← (opsional) taruh file mp4 cadangan di sini
```

## 1. Memasang link YouTube

1. Unggah video ke YouTube. Visibilitas boleh **Publik** atau **Tidak publik (Unlisted)**, jangan **Pribadi (Private)** karena video pribadi tidak bisa diputar di web.
2. Pastikan opsi **Izinkan penyematan (Allow embedding)** aktif (YouTube Studio → Detail video → Tampilkan lebih banyak → Lisensi).
3. Buka `js/config.js`, lalu isi:
   ```js
   youtubeUrl: "https://youtu.be/KODE_VIDEO_ANDA",
   ```
   Semua bentuk link diterima: `youtube.com/watch?v=…`, `youtu.be/…`, atau `youtube.com/shorts/…`.
4. (Opsional) Isi `dosen: "Nama Dosen"` agar tampil di footer.

Daftar bab video di samping pemutar sudah disesuaikan dengan durasi video 7:19. Jika video diganti, ubah detiknya di `chapters`.

## 2. Mencoba di komputer sendiri

- Cara cepat: klik dua kali `index.html`. Semua simulasi berjalan, tetapi video YouTube kadang menolak diputar dari file lokal.
- Cara yang disarankan: buka folder di **VS Code**, pasang ekstensi **Live Server**, lalu klik kanan `index.html` → *Open with Live Server*.

## 3. Deploy (pilih salah satu)

### Opsi A — Netlify Drop (paling cepat, ±1 menit)
1. Ekstrak ZIP sehingga Anda punya folder `web-kompleksitas` yang langsung berisi `index.html`.
2. Buka **https://app.netlify.com/drop**.
3. Seret (drag & drop) folder `web-kompleksitas` ke kotak yang tersedia.
4. Anda langsung mendapat link `https://nama-acak.netlify.app`.
5. **Login/daftar lalu klaim situsnya** agar tidak hilang. Nama situs bisa diganti di pengaturan proyek, mis. `kompleksitas-andika.netlify.app`.
6. Untuk memperbarui situs, buka dashboard proyek, lalu seret folder yang sudah diubah ke area *drag and drop* di bagian **Production deploys**.

### Opsi B — GitHub Pages (gratis, cocok untuk dikumpulkan bersama kode)
1. Login ke GitHub → **New repository**, beri nama mis. `kompleksitas-komputasi`, set **Public** → *Create repository*.
2. Klik **Add file → Upload files**, lalu seret **isi** folder (`index.html`, `css`, `js`, `README.md`). `index.html` harus berada di akar repo, bukan di dalam subfolder. Klik **Commit changes**.
3. Buka **Settings → Pages**.
4. Di **Build and deployment → Source**, pilih **Deploy from a branch**. Pilih branch **main** dan folder **/(root)**, lalu klik **Save**.
5. Tunggu 1–3 menit dan muat ulang halaman Settings → Pages. Link akan muncul:
   `https://USERNAME.github.io/kompleksitas-komputasi/`
6. Untuk memperbarui situs, unggah ulang file yang diubah. Situs akan terbit ulang otomatis.

### Opsi C — Vercel Drop
1. Buka **https://vercel.com/drop**.
2. Seret folder atau file ZIP, pilih tim, isi nama proyek, lalu klik **Deploy**.

## 4. Isi halaman

| Bagian | Konten interaktif |
|---|---|
| Video | Pemutar YouTube + lompat per bab |
| 01 Definisi | Slider pertumbuhan waktu vs memori |
| 02 Pengukuran | Simulasi pencarian linear/biner, grafik Big-O, kalkulator waktu eksekusi |
| 03 Kaitan BFA | Hierarki Chomsky (klik), simulasi DFA, Mesin Turing 0ᵏ1ᵏ + grafik langkah O(n²) |
| 04 Diagram CFG | Pembangkit pohon penurunan & derivasi terkiri, tabel CYK O(n³) |
| 05 Kelas | Tab P/NP/NPC/NP-Hard, Subset Sum (verifikasi vs brute force), SAT, rantai reduksi |
| 06 Peta Kelas | Diagram Euler P ≠ NP vs P = NP, letak 9 contoh masalah |
| 07 Pemanfaatan | 6 penerapan nyata + studi kasus rute kurir (TSP eksak vs heuristik) |
| 08 Kuis | 10 soal dengan pembahasan |

## 5. Tips presentasi lisan

Urutan yang enak dibawakan: **Definisi → Pengukuran (jalankan pencarian & kalkulator) → Kaitan BFA (putar Mesin Turing) → Diagram CFG → Kelas (Subset Sum brute force dengan n = 22–24 untuk menunjukkan ledakan eksponensial) → Peta Kelas → Pemanfaatan (TSP) → Kuis bersama kelas.**
