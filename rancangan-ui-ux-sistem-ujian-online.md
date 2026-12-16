# Rancangan UI/UX --- Sistem Ujian Online

**Versi:** 1.0\
**Platform:** Website responsif (desktop, tablet, dan ponsel)\
**Kapasitas awal:** 50 peserta bersamaan\
**Identitas visual:** Deep Green × White\
**Nama konsep sementara:** NALAR --- Examination Platform

## 1. Tujuan Desain

Membuat antarmuka sistem ujian online yang profesional, tenang, mudah
dipahami, dan minim distraksi. Sistem memiliki dua jenis pengguna: Admin
dan Peserta.

Desain menggunakan pendekatan **Editorial Utility --- Academic
Precision**. Hindari dashboard generik yang dipenuhi kartu, gradasi
dekoratif, ikon tanpa fungsi, bayangan berlebihan, dan animasi yang
tidak diperlukan.

## 2. Arah Visual

Karakter visual: - Bersih, terstruktur, dan tegas. - Mengutamakan
keterbacaan. - Memiliki ruang kosong yang cukup. - Menggunakan garis
pemisah dan hierarki tipografi. - Memprioritaskan fungsi di atas
dekorasi.

### Palet warna

  -----------------------------------------------------------------------
  Token             Warna             Kode              Penggunaan
  ----------------- ----------------- ----------------- -----------------
  Primary           Deep Forest Green `#103D2E`         Navigasi, tombol
                                                        utama, penekanan

  Primary Dark      Deep Green        `#183D30`         Judul dan teks
                                                        penting

  Background        White             `#FFFFFF`         Latar utama

  Surface           Soft Sage         `#EAF0EA`         Panel sekunder

  Border            Pale Green Gray   `#DCE5DD`         Garis pemisah

  Muted Text        Gray Green        `#52645A`         Teks sekunder

  Accent            Muted Gold        `#D4A94F`         Aksen kecil

  Success           Green             `#24734D`         Status berhasil

  Warning           Amber             `#B7791F`         Peringatan waktu

  Error             Red               `#B42318`         Kesalahan

  Neutral           Gray              `#68756C`         Status netral
  -----------------------------------------------------------------------

Putih menjadi latar dominan. Hijau tua digunakan konsisten untuk aksi
utama dan identitas. Warna status hanya digunakan untuk menyampaikan
keadaan yang bermakna.

## 3. Tipografi

Gunakan font sans-serif bersih seperti **Inter**, **Manrope**, atau font
sistem setara.

  Elemen                  Ukuran yang disarankan
  ----------------------- ------------------------
  Judul halaman desktop   28--36 px
  Judul halaman mobile    24--28 px
  Judul bagian            18--22 px
  Isi utama               14--16 px
  Label dan metadata      12--13 px

Gunakan angka tabular untuk timer, nomor soal, dan statistik agar angka
tidak bergeser ketika berubah.

## 4. Prinsip Layout dan Komponen

### Desktop

-   Sidebar ramping di sisi kiri.
-   Area konten utama dengan lebar terukur.
-   Header berisi judul, konteks, dan tindakan utama.
-   Tabel untuk data yang perlu dibandingkan.
-   Kartu hanya untuk mengelompokkan informasi terkait.

### Mobile

-   Navigasi admin menggunakan menu ringkas atau drawer.
-   Navigasi peserta menggunakan bottom navigation bila diperlukan.
-   Halaman pengerjaan soal satu kolom.
-   Tombol memiliki ukuran sentuh memadai.
-   Timer terlihat tanpa menutupi soal.

### Bentuk komponen

-   Sudut membulat tipis dan konsisten.
-   Garis batas halus.
-   Bayangan minimal atau tanpa bayangan.
-   Tanpa glassmorphism.
-   Animasi singkat hanya untuk umpan balik interaksi.

## 5. Struktur Navigasi

### Admin

1.  Overview
2.  Manajemen Peserta
3.  Bank Soal
4.  Manajemen Ujian
5.  Audio & Media
6.  Koreksi Jawaban
7.  Hasil Ujian
8.  Pengaturan

### Peserta

1.  Dashboard
2.  Ujian Tersedia
3.  Riwayat Ujian
4.  Profil / Akun

Saat peserta mengerjakan ujian, navigasi umum disembunyikan atau
diminimalkan agar tidak mengganggu fokus.

## 6. Rancangan Halaman Admin

### 6.1 Login Admin

Elemen: - Identitas produk NALAR. - Judul "Masuk ke Panel Admin". -
Input email atau username. - Input password dan kontrol
tampil/sembunyikan. - Tombol masuk. - Pesan kesalahan yang jelas.

Gunakan latar putih, panel login sederhana, dan tombol utama hijau tua.

### 6.2 Dashboard Admin / Overview

Informasi: - Jumlah peserta terdaftar. - Jumlah ujian aktif. - Jumlah
ujian selesai. - Ringkasan aktivitas ujian. - Peserta yang sedang
mengerjakan. - Akses cepat untuk membuat ujian atau menambah peserta.

Utamakan angka dan informasi yang membantu keputusan. Hindari grafik
yang tidak diperlukan.

### 6.3 Manajemen Peserta

Fitur: - Tabel peserta. - Pencarian dan filter status. - Tambah dan edit
peserta. - Aktifkan/nonaktifkan akun. - Reset password. - Impor peserta
dari Excel. - Riwayat ujian.

Kolom: ID peserta, nama, username/email, status akun, tanggal dibuat,
dan aksi.

### 6.4 Bank Soal

Fitur: - Daftar soal dan filter. - Tambah soal manual. - Impor soal
Excel. - Pratinjau, edit, dan hapus soal. - Atur bobot dan kunci
jawaban. - Hubungkan file audio atau gambar.

Form soal dibagi menjadi: pertanyaan, jenis soal, pilihan, kunci
jawaban, bobot, dan media pendukung.

### 6.5 Manajemen Ujian

Informasi: nama ujian, jadwal mulai dan selesai, durasi, jumlah soal,
status, jumlah peserta, dan aksi.

Alur pembuatan ujian: 1. Informasi dasar. 2. Jadwal dan durasi. 3.
Pemilihan soal. 4. Pengaturan nilai dan hasil. 5. Pratinjau. 6.
Publikasi.

### 6.6 Audio & Media

-   Unggah file ke Google Drive.
-   Daftar media dan jenis file.
-   Simpan ID file Drive.
-   Hubungkan media ke soal.
-   Pratinjau audio bila diizinkan.

Jangan tampilkan URL atau kredensial penyimpanan sensitif kepada
peserta.

### 6.7 Koreksi Jawaban

-   Daftar jawaban yang menunggu koreksi.
-   Filter ujian dan peserta.
-   Tampilan jawaban peserta.
-   Input nilai manual dan catatan koreksi.
-   Simpan dan finalisasi.

### 6.8 Hasil Ujian

Tampilkan nama peserta, nama ujian, waktu mulai dan selesai, status
pengumpulan, benar/salah/kosong, nilai otomatis, nilai manual, dan nilai
akhir.

Sediakan pencarian, filter, detail hasil, serta ekspor CSV/Excel.

## 7. Rancangan Halaman Peserta

### 7.1 Login Peserta

Identitas platform, input username/email, input password, tombol masuk,
dan pesan validasi.

### 7.2 Dashboard Peserta

-   Sapaan singkat.
-   Daftar ujian tersedia.
-   Status dan jadwal ujian.
-   Durasi dan jumlah soal.
-   Riwayat ujian.

Setiap ujian memiliki satu tindakan utama, misalnya "Lihat Detail" atau
"Lanjutkan Ujian".

### 7.3 Detail dan Instruksi Ujian

Tampilkan nama ujian, jadwal, durasi, jumlah soal, aturan satu kali
percobaan, batas audio dua kali per soal, timer tetap berjalan setelah
keluar, dan pengiriman otomatis ketika waktu habis.

Tombol utama: **Mulai Ujian**.

Sebelum membuat percobaan, backend memeriksa jadwal, status ujian, dan
riwayat attempt peserta.

### 7.4 Halaman Pengerjaan Ujian

Susunan: 1. Header ringkas berisi nama ujian. 2. Timer yang selalu
terlihat. 3. Nomor dan progres soal. 4. Konten pertanyaan. 5. Audio atau
gambar jika tersedia. 6. Pilihan jawaban. 7. Status penyimpanan. 8.
Navigasi sebelumnya/berikutnya. 9. Navigasi nomor soal. 10. Tombol kirim
ujian.

Area soal menjadi fokus visual utama. Hilangkan sidebar dan elemen
dekoratif selama ujian.

### 7.5 Navigasi Nomor Soal

  Status                        Tampilan
  ----------------------------- --------------------------
  Aktif                         Hijau tua
  Sudah dijawab dan tersimpan   Hijau lembut
  Belum dijawab                 Putih dengan garis batas
  Gagal disimpan                Merah dengan keterangan

Peserta dapat berpindah nomor soal. Status harus berasal dari data yang
dikonfirmasi backend.

### 7.6 Komponen Audio

-   Tombol putar.
-   Indikator kesempatan, misalnya "Kesempatan tersisa: 2".
-   Status memuat atau gagal.
-   Pesan ketika batas pemutaran tercapai.

Backend mengurangi kesempatan secara atomik sebelum memberikan akses
pemutaran. Refresh tidak boleh mengembalikan kesempatan.

### 7.7 Konfirmasi Pengiriman

Tampilkan jumlah soal terjawab, jumlah belum dijawab, peringatan bahwa
jawaban tidak dapat diubah setelah dikirim, tombol kembali mengerjakan,
dan tombol konfirmasi kirim.

Ketika waktu habis, server mengirim otomatis tanpa menunggu tindakan
peserta.

### 7.8 Halaman Hasil Peserta

Tampilkan status ujian, nilai akhir, ringkasan benar/salah/kosong,
status koreksi manual, dan waktu pengerjaan sesuai pengaturan admin.

Kunci jawaban tidak ditampilkan kecuali admin mengaktifkan pembahasan.

## 8. Status dan Umpan Balik Sistem

  Keadaan              Tampilan   Pesan
  -------------------- ---------- -----------------------------------------
  Tersimpan            Hijau      Jawaban berhasil disimpan
  Menyimpan            Netral     Menyimpan jawaban...
  Gagal simpan         Merah      Jawaban belum tersimpan. Coba lagi
  Waktu hampir habis   Amber      Waktu ujian hampir habis
  Audio habis          Netral     Batas pemutaran audio tercapai
  Ujian terkirim       Hijau      Ujian berhasil dikirim
  Ujian terkunci       Netral     Ujian telah selesai dan jawaban dikunci

Jangan menganggap jawaban tersimpan hanya karena peserta memilih opsi.
Tampilkan status berhasil setelah backend mengonfirmasi penyimpanan.

## 9. Responsif

### Desktop

-   Sidebar tetap untuk admin.
-   Tabel dapat menampilkan banyak kolom.
-   Konten ujian memiliki lebar terukur.
-   Navigasi soal dapat ditempatkan di panel samping.

### Tablet

-   Sidebar dapat diciutkan.
-   Tabel dapat digeser horizontal bila perlu.
-   Area soal tetap satu kolom.

### Mobile

-   Navigasi ringkas.
-   Satu kolom.
-   Pilihan jawaban memiliki area sentuh besar.
-   Timer dan progres mudah terlihat.
-   Navigasi soal dapat dibuka melalui panel khusus.
-   Tombol aksi utama mudah dijangkau ibu jari.

## 10. Prinsip Anti UI-Slop

1.  Hindari gradasi hijau generik.
2.  Jangan menjadikan setiap elemen sebagai kartu.
3.  Jangan memakai ikon jika teks lebih jelas.
4.  Hindari ilustrasi stok yang tidak relevan.
5.  Hindari bayangan besar dan efek kaca.
6.  Jangan memakai animasi yang mengganggu konsentrasi.
7.  Gunakan tipografi, ruang kosong, garis, dan kontras untuk membangun
    hierarki.
8.  Gunakan hijau tua untuk tindakan utama dan identitas.
9.  Minimalkan distraksi pada halaman ujian.
10. Pastikan setiap tombol mempunyai fungsi nyata.
11. Gunakan bahasa antarmuka Indonesia yang konsisten.
12. Rancang keadaan kosong, memuat, gagal, dan berhasil untuk fitur
    penting.

## 11. Aksesibilitas dan Kemudahan Penggunaan

-   Kontras teks dan latar harus mudah dibaca.
-   Jangan gunakan warna sebagai satu-satunya penanda status.
-   Semua kontrol dapat digunakan dengan keyboard.
-   Label input harus jelas.
-   Ukuran target sentuh mobile harus memadai.
-   Pesan kesalahan menjelaskan tindakan yang dapat dilakukan.
-   Fokus keyboard harus terlihat.
-   Timer harus terbaca dan tidak bergantung pada animasi.

## 12. Aturan UX yang Bergantung pada Backend

Backend menjadi sumber kebenaran untuk: - Status login dan role. -
Kelayakan memulai ujian. - Satu percobaan per peserta per ujian. - Waktu
mulai dan batas waktu. - Penyimpanan jawaban. - Status submitted dan
penguncian jawaban. - Jumlah pemutaran audio. - Kunci jawaban dan
penilaian. - Hak akses hasil.

Jika koneksi terputus, UI menandai jawaban yang belum terkonfirmasi dan
mencoba sinkronisasi kembali. Jangan tampilkan status "tersimpan"
sebelum server mengonfirmasi.

## 13. Daftar Layar yang Harus Dibuat

### Admin

-   [ ] Login admin
-   [ ] Dashboard overview
-   [ ] Daftar peserta
-   [ ] Tambah/edit peserta
-   [ ] Impor peserta
-   [ ] Daftar bank soal
-   [ ] Form tambah/edit soal
-   [ ] Impor soal Excel dan pratinjau
-   [ ] Daftar ujian
-   [ ] Wizard buat/edit ujian
-   [ ] Detail ujian dan pemantauan peserta
-   [ ] Audio & media
-   [ ] Koreksi manual
-   [ ] Hasil ujian
-   [ ] Detail hasil
-   [ ] Pengaturan

### Peserta

-   [ ] Login peserta
-   [ ] Dashboard peserta
-   [ ] Daftar ujian
-   [ ] Detail dan instruksi ujian
-   [ ] Halaman pengerjaan pilihan ganda
-   [ ] Halaman soal audio
-   [ ] Navigasi soal
-   [ ] Konfirmasi pengiriman
-   [ ] Status ujian selesai
-   [ ] Hasil ujian
-   [ ] Riwayat ujian
-   [ ] Profil/akun

## 14. Kriteria Penerimaan UI/UX

Desain dapat diterima apabila: - Seluruh layar utama admin dan peserta
tersedia. - Konsistensi warna, tipografi, tombol, formulir, dan status
terjaga. - Layout berfungsi pada desktop dan mobile. - Peserta memahami
cara memulai dan mengirim ujian. - Timer dan status penyimpanan terlihat
jelas. - Peserta mengenali soal yang sudah dan belum dijawab. - Status
audio dan batas pemutaran mudah dipahami. - Keadaan gagal, memuat,
kosong, dan berhasil telah dirancang. - Tidak ada tombol dekoratif tanpa
fungsi. - Halaman ujian bebas dari elemen yang tidak relevan.

## 15. Catatan Implementasi

Dokumen ini merupakan spesifikasi desain dan pengalaman pengguna, bukan
implementasi aplikasi. Integrasi Google Sheets, Google Apps Script,
Google Drive, autentikasi, timer server, dan penguncian jawaban harus
dibangun serta diuji terpisah.

Target 50 peserta bersamaan harus diuji dengan simulasi beban. Google
Sheets dan Apps Script memiliki kuota serta batas eksekusi; desain UI
tidak menghilangkan batasan tersebut.

------------------------------------------------------------------------

**Arah akhir:** platform ujian dengan tampilan putih dan hijau tua, gaya
editorial yang khas, navigasi sederhana, pengalaman mengerjakan soal
yang fokus, dan status sistem yang transparan.
