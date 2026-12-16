# Product Requirements Document (PRD)

## Sistem Ujian Online --- NALAR Examination Platform

**Versi:** 1.0\
**Status:** Draft spesifikasi produk\
**Nama produk sementara:** NALAR --- Examination Platform

------------------------------------------------------------------------

## 1. Ringkasan Produk

NALAR adalah platform ujian online responsif untuk digunakan melalui
komputer maupun ponsel. Sistem memiliki dua peran utama, yaitu **Admin**
dan **Peserta**. Admin mengelola peserta, ujian, bank soal, media audio,
penilaian, dan hasil. Peserta dapat melihat ujian yang tersedia,
mengerjakan ujian sesuai jadwal, menyimpan jawaban, dan mengirimkan
hasil.

Sistem dirancang agar aturan ujian ditegakkan oleh backend, bukan hanya
oleh antarmuka browser. Hal ini mencakup autentikasi, hak akses, jadwal,
batas waktu, satu kali percobaan, pembatasan pemutaran audio,
penyimpanan jawaban, pengiriman otomatis, dan penguncian jawaban.

## 2. Tujuan Produk

1.  Menyediakan proses ujian online yang mudah digunakan di desktop dan
    perangkat mobile.
2.  Memudahkan admin mengelola peserta, ujian, soal, audio, dan hasil.
3.  Menjaga integritas ujian melalui aturan yang ditegakkan di server.
4.  Menyimpan jawaban secara berkala agar risiko kehilangan jawaban
    berkurang.
5.  Mendukung penilaian otomatis dan penilaian manual.
6.  Mendukung sekitar 50 peserta yang mengakses ujian secara bersamaan,
    dengan validasi melalui uji beban sebelum produksi.

## 3. Ruang Lingkup

### 3.1 Termasuk dalam cakupan

-   Login dan otorisasi berdasarkan peran.
-   Dashboard admin dan peserta.
-   Manajemen peserta.
-   Manajemen ujian, jadwal, durasi, dan status publikasi.
-   Bank soal dan pengelolaan pilihan jawaban.
-   Pembuatan soal manual dan impor soal dari Excel.
-   Soal pilihan ganda, soal berbasis audio, soal dengan gambar, dan
    soal yang memerlukan koreksi manual.
-   Pengelolaan file audio melalui Google Drive.
-   Pengerjaan ujian, navigasi soal, timer, penyimpanan jawaban, dan
    pengiriman.
-   Pembatasan satu percobaan per peserta per ujian.
-   Batas pemutaran audio maksimal dua kali per soal dalam satu
    percobaan.
-   Penilaian otomatis dan manual.
-   Rekap hasil dan ekspor data.
-   Log aktivitas penting.

### 3.2 Di luar cakupan awal

-   Aplikasi native Android/iOS.
-   Proctoring berbasis kamera atau pemantauan layar.
-   Integrasi pembayaran.
-   Integrasi LMS pihak ketiga.
-   Analitik lanjutan atau laporan prediktif.
-   Dukungan ujian dengan kebutuhan transaksi berskala sangat besar
    tanpa perubahan arsitektur.

## 4. Peran dan Hak Akses

### 4.1 Admin

Admin dapat: - Login ke area administrasi. - Membuat, melihat, mengubah,
menonaktifkan, dan mengelola akun peserta. - Membuat dan mengelola
ujian. - Mengatur tanggal/jam mulai, tanggal/jam selesai, durasi, dan
status ujian. - Membuat soal secara manual. - Mengimpor soal dari Excel
dan meninjau hasil impor sebelum disimpan. - Mengelola pilihan jawaban,
kunci jawaban, bobot, gambar, dan referensi audio. - Mengunggah audio ke
Google Drive dan menghubungkan file ke soal. - Memantau status dan
progres ujian. - Melakukan koreksi manual untuk soal yang
memerlukannya. - Melihat, mengunduh, dan mengekspor hasil ujian. -
Melihat log aktivitas yang relevan.

### 4.2 Peserta

Peserta dapat: - Login menggunakan akun yang disediakan. - Melihat
dashboard dan ujian yang tersedia. - Melihat jadwal, durasi, dan
instruksi ujian. - Memulai ujian jika memenuhi syarat. - Menjawab dan
berpindah antarsoal. - Memutar audio dengan batas maksimal dua kali per
soal. - Melihat status penyimpanan jawaban. - Mengirimkan ujian sebelum
waktu berakhir. - Melihat status ujian dan hasil jika admin
mengizinkannya.

Peserta tidak dapat: - Mengubah kunci jawaban atau bobot soal. -
Mengulang ujian yang sudah pernah dimulai atau diselesaikan. - Mengubah
jawaban setelah ujian dikirim atau waktu habis. - Mengatur ulang timer
melalui refresh, logout, atau login kembali.

## 5. Kebutuhan Fungsional

### 5.1 Autentikasi dan otorisasi

-   Sistem menyediakan halaman login.
-   Backend memvalidasi identitas pengguna dan perannya.
-   Endpoint admin hanya dapat diakses oleh admin yang terautentikasi.
-   Peserta hanya dapat mengakses ujian dan data miliknya sendiri.
-   Akses langsung ke Google Sheets dari browser tidak diperbolehkan.
-   Sesi harus ditangani secara aman dan divalidasi pada setiap operasi
    sensitif.

### 5.2 Dashboard admin

Dashboard menampilkan ringkasan yang relevan, misalnya: - Jumlah
peserta. - Jumlah ujian aktif atau terjadwal. - Jumlah peserta yang
sedang mengerjakan. - Jumlah ujian yang telah dikumpulkan. - Ringkasan
hasil terbaru.

### 5.3 Manajemen peserta

Admin dapat: - Menambah peserta. - Mengubah data peserta. - Mengaktifkan
atau menonaktifkan akun. - Mencari dan memfilter peserta. - Melihat
riwayat ujian peserta.

Data minimum peserta: - ID peserta. - Nama. - Username atau identitas
login. - Password yang disimpan dalam bentuk hash bila autentikasi
dikelola aplikasi. - Status akun. - Peran. - Waktu pembuatan dan
perubahan data.

### 5.4 Manajemen ujian

Admin dapat membuat ujian dengan data: - ID ujian. - Nama/judul ujian. -
Deskripsi atau instruksi. - Waktu mulai. - Waktu berakhir. - Durasi
dalam menit. - Status: draft, terjadwal, aktif, selesai, atau
diarsipkan. - Pengaturan publikasi hasil. - Pengaturan urutan soal jika
diperlukan.

Backend harus memvalidasi jadwal dan kelayakan peserta saat ujian
dimulai.

### 5.5 Bank soal

Sistem mendukung: - Pilihan ganda. - Pilihan ganda dengan audio. - Soal
dengan gambar. - Soal yang dinilai manual.

Setiap soal dapat memiliki: - ID soal dan ID ujian/bank soal. - Teks
pertanyaan. - Jenis soal. - Daftar pilihan jawaban jika relevan. - Kunci
jawaban untuk soal otomatis. - Bobot/nilai. - Referensi gambar atau
audio. - Status aktif. - Urutan tampilan.

Admin dapat membuat, mengubah, menghapus atau menonaktifkan soal sesuai
status penggunaannya. Perubahan soal yang sudah dipakai dalam percobaan
aktif harus dikendalikan agar tidak mengubah konteks ujian peserta
secara tidak sengaja.

### 5.6 Impor soal dari Excel

-   Admin dapat mengunggah file Excel dengan format template yang
    ditentukan.
-   Sistem memvalidasi kolom wajib, tipe soal, pilihan jawaban, kunci,
    bobot, dan referensi media.
-   Sistem menampilkan pratinjau dan kesalahan sebelum data disimpan.
-   Baris yang tidak valid harus ditandai dengan alasan yang jelas.
-   Admin mengonfirmasi impor setelah meninjau pratinjau.
-   Impor tidak boleh diam-diam melewati baris yang gagal.

### 5.7 Audio dan media

-   Admin dapat mengunggah file audio ke Google Drive dan
    menghubungkannya dengan soal.
-   File harus memiliki izin akses yang sesuai untuk peserta ujian,
    tanpa membuka seluruh folder atau spreadsheet ke publik.
-   Backend mengatur pemberian akses audio.
-   Setiap peserta hanya boleh memutar audio maksimal dua kali per soal
    dalam satu percobaan.
-   Penghitungan pemutaran disimpan di backend dan tidak boleh kembali
    ke nol karena refresh, logout, atau login ulang.
-   Permintaan pemutaran harus divalidasi dan dicatat secara konsisten
    di server.
-   Jika akses audio gagal, peserta mendapat pesan kesalahan yang jelas;
    sistem tidak boleh mengurangi kuota secara keliru sebelum pemutaran
    dapat dimulai sesuai desain teknis.

### 5.8 Halaman pengerjaan ujian

Antarmuka peserta menampilkan: - Judul dan instruksi ujian. - Timer yang
tersisa. - Nomor dan isi soal. - Pilihan jawaban atau kontrol input
sesuai tipe soal. - Navigasi nomor soal. - Status jawaban: belum
dijawab, tersimpan, sedang aktif, atau gagal disimpan. - Tombol kirim
ujian.

Antarmuka harus responsif dan mudah digunakan pada layar kecil. Target
sentuh harus memadai dan timer tetap mudah terlihat.

### 5.9 Timer dan batas waktu

-   Durasi dimulai berdasarkan waktu server saat percobaan ujian resmi
    dimulai.
-   Waktu mulai dan batas akhir percobaan disimpan di backend.
-   Browser hanya menampilkan hitung mundur berdasarkan data server.
-   Refresh, menutup tab, logout, atau login ulang tidak boleh mengatur
    ulang timer.
-   Saat peserta kembali sebelum batas waktu, sistem melanjutkan
    percobaan yang sama dengan sisa waktu yang dihitung server.
-   Ketika waktu habis, backend mengunci percobaan dan melakukan
    pengiriman otomatis atas jawaban yang telah tersimpan.
-   Timer browser bukan sumber kebenaran.

### 5.10 Satu percobaan per peserta

-   Satu peserta hanya boleh memiliki satu percobaan untuk satu ujian.
-   Pengecekan dilakukan di backend sebelum percobaan dibuat.
-   Jika peserta keluar sebelum ujian selesai, peserta dapat kembali ke
    percobaan yang sama selama masih dalam batas waktu.
-   Peserta tidak boleh membuat percobaan baru dengan refresh,
    logout/login, membuka tab baru, atau mengirim permintaan berulang.
-   Percobaan yang sudah dikirim atau kedaluwarsa tidak dapat dibuka
    kembali untuk mengubah jawaban.

### 5.11 Penyimpanan jawaban

-   Jawaban disimpan secara berkala dan ketika peserta berpindah soal
    atau melakukan tindakan penting.
-   Backend mengonfirmasi apakah penyimpanan berhasil.
-   UI hanya menampilkan status "tersimpan" setelah menerima konfirmasi
    backend.
-   Jika penyimpanan gagal, UI menampilkan status gagal dan menyediakan
    mekanisme mencoba kembali.
-   Penyimpanan harus memeriksa status percobaan dan batas waktu sebelum
    menerima perubahan.
-   Permintaan berulang harus ditangani secara idempoten agar tidak
    membuat data ganda atau merusak jawaban.

### 5.12 Pengiriman dan penguncian

-   Peserta dapat mengirimkan ujian sebelum waktu habis.
-   Sistem menampilkan konfirmasi sebelum pengiriman manual.
-   Setelah pengiriman berhasil, status percobaan menjadi submitted.
-   Jawaban dikunci dan tidak dapat diedit.
-   Saat waktu habis, backend melakukan auto-submit berdasarkan jawaban
    yang sudah tersimpan.
-   Pengiriman ganda harus aman dan tidak menghasilkan hasil duplikat.

### 5.13 Penilaian

-   Soal pilihan ganda dinilai otomatis berdasarkan kunci jawaban dan
    bobot.
-   Soal yang memerlukan penilaian manual masuk ke antrean koreksi
    admin.
-   Admin dapat memberikan nilai dan catatan koreksi bila diperlukan.
-   Sistem menghitung nilai akhir sesuai aturan penilaian yang
    ditentukan.
-   Perubahan nilai manual harus dicatat dalam log aktivitas.

### 5.14 Hasil dan ekspor

Admin dapat: - Melihat hasil per ujian. - Melihat hasil per peserta. -
Melihat nilai, status, waktu mulai, waktu submit, dan status koreksi. -
Memfilter dan mengurutkan hasil. - Mengekspor hasil untuk kebutuhan
administrasi.

Peserta hanya dapat melihat hasilnya sendiri apabila publikasi hasil
telah diaktifkan.

### 5.15 Log aktivitas

Sistem mencatat aktivitas penting, seperti: - Login dan kegagalan
login. - Pembuatan atau perubahan ujian. - Perubahan soal dan kunci
jawaban. - Mulai ujian. - Penyimpanan jawaban. - Permintaan pemutaran
audio. - Submit manual atau otomatis. - Koreksi manual dan perubahan
nilai.

Log sebaiknya memuat waktu server, aktor, jenis tindakan, dan referensi
objek terkait.

## 6. Aturan Bisnis Kritis

1.  Backend adalah sumber kebenaran untuk waktu, percobaan, jawaban,
    akses, dan nilai.
2.  Satu peserta hanya memiliki satu percobaan per ujian.
3.  Peserta yang kembali sebelum deadline melanjutkan percobaan yang
    sama.
4.  Timer tidak dapat direset oleh aktivitas di browser.
5.  Audio maksimal diputar dua kali per soal per percobaan.
6.  Jawaban hanya dianggap tersimpan setelah backend mengonfirmasi.
7.  Jawaban yang telah dikirim atau kedaluwarsa tidak dapat diubah.
8.  Auto-submit menggunakan jawaban yang sudah tersimpan di server.
9.  Kunci jawaban tidak boleh dikirim ke browser peserta sebelum
    diperlukan dan diizinkan.
10. Spreadsheet dan data administrasi tidak boleh dapat diakses langsung
    oleh browser peserta.

## 7. Arsitektur Teknologi

### 7.1 Stack yang dipilih

  Lapisan             Teknologi
  ------------------- ----------------------------------------
  Frontend            Next.js
  Backend/API         Google Apps Script
  Database awal       Google Sheets
  Penyimpanan media   Google Drive
  Hosting frontend    Vercel atau hosting kompatibel Next.js

### 7.2 Prinsip arsitektur

-   Browser berkomunikasi dengan backend, bukan langsung dengan Google
    Sheets.
-   Backend memvalidasi autentikasi, peran, jadwal, percobaan, waktu,
    jawaban, audio, submit, dan penilaian.
-   Google Sheets tidak boleh dibagikan secara publik.
-   Kunci jawaban dan data sensitif hanya tersedia untuk endpoint yang
    berwenang.
-   Operasi kritis perlu perlindungan terhadap permintaan bersamaan,
    duplikasi, dan race condition.

### 7.3 Catatan batasan Google Sheets dan Apps Script

Google Sheets dan Apps Script cocok untuk prototipe atau penggunaan
dengan skala terbatas, tetapi bukan basis data transaksional penuh.
Kuota Apps Script, waktu eksekusi, konkurensi, latensi, dan batas
layanan Google dapat menjadi risiko saat banyak peserta mengakses sistem
bersamaan.

Target awal adalah sekitar 50 peserta simultan. Target ini wajib
divalidasi dengan uji beban realistis. Jika kebutuhan reliabilitas,
konkurensi, atau volume meningkat, pertimbangkan migrasi ke basis data
transaksional seperti PostgreSQL.

## 8. Struktur Data Google Sheets

Tab yang direncanakan:

  -----------------------------------------------------------------------
  Tab                     Tujuan                  Kolom utama
                                                  (konseptual)
  ----------------------- ----------------------- -----------------------
  `Users`                 Akun dan peran          user_id, name,
                                                  username,
                                                  password_hash, role,
                                                  status

  `Exams`                 Konfigurasi ujian       exam_id, title,
                                                  instructions, start_at,
                                                  end_at, duration,
                                                  status

  `Questions`             Data soal               question_id, exam_id,
                                                  type, question_text,
                                                  media_id, weight, order

  `Options`               Pilihan jawaban         option_id, question_id,
                                                  option_text,
                                                  option_order

  `Attempts`              Percobaan peserta       attempt_id, exam_id,
                                                  user_id, started_at,
                                                  deadline_at, status,
                                                  submitted_at

  `Answers`               Jawaban peserta         answer_id, attempt_id,
                                                  question_id,
                                                  answer_value, saved_at

  `Results`               Nilai dan hasil         result_id, attempt_id,
                                                  auto_score,
                                                  manual_score,
                                                  final_score, status

  `Audio`                 Metadata audio          audio_id,
                                                  drive_file_id,
                                                  file_name,
                                                  access_metadata

  `ActivityLogs`          Audit aktivitas         log_id, actor_id,
                                                  action, object_type,
                                                  object_id,
                                                  server_timestamp
  -----------------------------------------------------------------------

Catatan: - Nama dan tipe kolom final perlu ditetapkan sebelum
implementasi. - ID harus unik dan stabil. - Hindari menjadikan nomor
baris spreadsheet sebagai identitas permanen. - Operasi yang memerlukan
konsistensi harus memakai mekanisme penguncian dan validasi yang sesuai
dengan keterbatasan Apps Script. - Jangan menyimpan password dalam
bentuk teks biasa.

## 9. Kebutuhan Nonfungsional

### 9.1 Responsivitas

-   Berjalan pada ponsel, tablet, dan desktop.
-   Antarmuka ujian satu kolom pada layar kecil.
-   Navigasi dan tombol memiliki area sentuh yang nyaman.

### 9.2 Kinerja

-   Halaman utama dan daftar soal harus terasa responsif.
-   Penyimpanan jawaban tidak boleh menghambat navigasi secara
    berlebihan.
-   Media audio harus diakses secara efisien.
-   Uji beban dilakukan untuk skenario 50 peserta simultan, termasuk
    autosave dan submit bersamaan.

### 9.3 Keamanan

-   Validasi role dan kepemilikan data dilakukan di backend.
-   Password disimpan dengan hashing yang sesuai jika autentikasi
    aplikasi digunakan.
-   Spreadsheet tidak dibuka untuk publik.
-   Endpoint sensitif memvalidasi sesi, status percobaan, dan waktu
    server.
-   Kunci jawaban tidak diekspos ke klien peserta.
-   Log tidak menyimpan rahasia autentikasi.

### 9.4 Keandalan

-   Jawaban tersimpan di server secara berkala.
-   Gangguan koneksi menampilkan status yang jelas.
-   Peserta dapat melanjutkan percobaan yang sama selama masih memenuhi
    aturan.
-   Submit dan auto-submit harus aman terhadap pemanggilan berulang.

### 9.5 Aksesibilitas dan kegunaan

-   Kontras teks memadai.
-   Status tidak hanya dibedakan dengan warna.
-   Navigasi keyboard dipertimbangkan.
-   Label dan pesan kesalahan mudah dipahami.
-   Timer menggunakan angka yang mudah dibaca.

## 10. Alur Pengguna Utama

### Admin

1.  Login.
2.  Membuat atau memilih ujian.
3.  Mengatur jadwal dan durasi.
4.  Membuat soal atau mengimpor Excel.
5.  Menghubungkan gambar/audio.
6.  Memeriksa kunci jawaban dan bobot.
7.  Mempublikasikan ujian.
8.  Memantau progres peserta.
9.  Melakukan koreksi manual bila diperlukan.
10. Melihat dan mengekspor hasil.

### Peserta

1.  Login.
2.  Melihat ujian yang tersedia.
3.  Membaca instruksi.
4.  Memulai ujian.
5.  Menjawab soal dan memutar audio sesuai batas.
6.  Jawaban tersimpan dan statusnya ditampilkan.
7.  Berpindah soal atau kembali setelah terputus.
8.  Mengirimkan ujian atau terkena auto-submit saat waktu habis.
9.  Melihat status/hasil sesuai pengaturan admin.

## 11. Kriteria Penerimaan

### Autentikasi

-   [ ] Peserta tidak dapat membuka halaman admin.
-   [ ] Admin dapat mengelola fitur sesuai perannya.
-   [ ] Pengguna tidak dapat membaca data peserta lain melalui
    manipulasi request.

### Ujian dan percobaan

-   [ ] Peserta yang memenuhi jadwal dapat memulai ujian.
-   [ ] Peserta tidak dapat membuat percobaan kedua.
-   [ ] Refresh dan login ulang melanjutkan percobaan yang sama.
-   [ ] Timer tetap berdasarkan waktu server.
-   [ ] Peserta tidak dapat mengubah jawaban setelah submit.

### Jawaban dan audio

-   [ ] Jawaban tersimpan di backend.
-   [ ] UI hanya menampilkan tersimpan setelah konfirmasi server.
-   [ ] Gangguan koneksi ditampilkan dengan status yang jelas.
-   [ ] Audio tidak dapat diputar lebih dari dua kali per soal per
    percobaan, termasuk setelah refresh/login ulang.

### Submit dan penilaian

-   [ ] Submit manual mengunci jawaban.
-   [ ] Waktu habis memicu auto-submit.
-   [ ] Pilihan ganda dinilai otomatis.
-   [ ] Soal manual dapat dikoreksi admin.
-   [ ] Hasil dapat dilihat dan diekspor oleh admin.

### Kinerja

-   [ ] Uji beban 50 peserta simultan berhasil pada skenario yang
    disepakati.
-   [ ] Autosave dan submit bersamaan tidak menyebabkan data hilang atau
    percobaan ganda.

## 12. Risiko dan Mitigasi

  -----------------------------------------------------------------------
  Risiko                  Dampak                  Mitigasi
  ----------------------- ----------------------- -----------------------
  Kuota Apps Script       Operasi tertunda/gagal  Uji beban, batching,
                                                  caching yang aman,
                                                  monitoring kuota

  Konkurensi Google       Konflik atau data tidak Locking, ID stabil,
  Sheets                  konsisten               operasi idempoten,
                                                  validasi ulang

  Koneksi peserta         Jawaban belum terkirim  Autosave, retry,
  terputus                                        indikator status,
                                                  resume attempt

  Manipulasi timer di     Pelanggaran waktu       Validasi waktu hanya di
  browser                                         backend

  Manipulasi batas audio  Pemutaran berlebih      Counter server-side dan
                                                  validasi atomik

  Akses data tidak sah    Kebocoran data/kunci    Otorisasi backend,
                                                  spreadsheet privat,
                                                  minimisasi data

  Auto-submit tidak       Ujian melewati deadline Pemeriksaan deadline
  berjalan                                        pada endpoint dan
                                                  proses terjadwal
                                                  sebagai lapisan
                                                  tambahan
  -----------------------------------------------------------------------

## 13. Tahapan Pengembangan

1.  **Fondasi:** struktur proyek, autentikasi, role, koneksi backend,
    dan struktur data.
2.  **Administrasi:** manajemen peserta, ujian, bank soal, dan impor
    Excel.
3.  **Media:** integrasi Google Drive dan pembatasan audio.
4.  **Pengerjaan ujian:** dashboard peserta, timer server, autosave,
    resume, navigasi, submit.
5.  **Penilaian:** penilaian otomatis/manual, hasil, dan ekspor.
6.  **Pengujian:** keamanan, skenario gangguan koneksi, konkurensi, dan
    uji beban.
7.  **Peluncuran:** konfigurasi produksi, backup, monitoring, dan
    panduan admin.

## 14. Pertanyaan yang Perlu Diputuskan Sebelum Produksi

-   Apakah hasil langsung ditampilkan kepada peserta atau hanya setelah
    admin memublikasikannya?
-   Apakah urutan soal dan pilihan jawaban diacak?
-   Bagaimana rumus nilai akhir dan pembulatan?
-   Apakah ada nilai negatif untuk jawaban salah?
-   Bagaimana prosedur admin jika peserta mengalami gangguan teknis
    berat?
-   Format template Excel final seperti apa?
-   Apakah akun peserta dibuat admin atau melalui impor massal?
-   Berapa lama data ujian dan log disimpan?

------------------------------------------------------------------------

**Catatan:** Dokumen ini menjadi acuan kebutuhan produk awal. Detail
teknis seperti format kolom final, mekanisme autentikasi, dan strategi
akses file Drive harus ditetapkan pada tahap desain teknis sebelum
implementasi produksi.
