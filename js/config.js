/* ==========================================================
   KONFIGURASI SITUS — cukup ubah file ini saja.
   ========================================================== */
const SITE_CONFIG = {
  // 1) Tempel link YouTube video Anda di sini (format apa pun boleh):
  //    https://www.youtube.com/watch?v=XXXXXXXXXXX
  //    https://youtu.be/XXXXXXXXXXX
  //    https://www.youtube.com/shorts/XXXXXXXXXXX
  youtubeUrl: "https://youtu.be/3nsZ7BZF75E",

  // 2) (Opsional) Video cadangan dari folder proyek, dipakai jika youtubeUrl kosong.
  //    Contoh: "video/Video_Kompleksitas_Komputasi.mp4"  (salin file mp4 ke folder video/)
  localVideo: "",

  // 3) Identitas penyusun (tampil di bagian atas & footer)
  nama: "Andika Fauzan Sunarko",
  nim: "D121241091",
  prodi: "Departemen Teknik Informatika, Universitas Hasanuddin",
  mataKuliah: "Bahasa Formal dan Automata",
  dosen: "", // isi nama dosen jika perlu, mis. "Dr. ..."
  tahun: "2026",

  // 4) Bab video (detik) — sesuai video "Video_Kompleksitas_Komputasi.mp4"
  chapters: [
    { t: 0, label: "Pembuka" },
    { t: 14, label: "Apa itu kompleksitas komputasi?" },
    { t: 51, label: "Cara mengukur" },
    { t: 127, label: "Kaitan dengan BFA" },
    { t: 201, label: "Kelas P" },
    { t: 235, label: "Kelas NP" },
    { t: 281, label: "NP-Complete" },
    { t: 333, label: "NP-Hard" },
    { t: 371, label: "Peta kelas & P vs NP" },
    { t: 405, label: "Ringkasan" },
  ],
};
