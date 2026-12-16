# Workflow Sistem Ujian Online

## NALAR --- Examination Platform

**Versi:** 1.0\
**Status:** Dokumen alur sistem\
**Arsitektur:** Next.js + Google Apps Script + Google Sheets + Google
Drive

------------------------------------------------------------------------

## 1. Gambaran Alur Sistem

Sistem memiliki dua alur utama: alur Admin dan alur Peserta. Semua
operasi yang menentukan keamanan dan integritas ujian diproses dan
divalidasi oleh backend.

``` mermaid
flowchart TD
    A[Pengguna membuka aplikasi] --> B[Login]
    B --> C{Autentikasi berhasil?}
    C -- Tidak --> D[Tampilkan pesan gagal]
    D --> B
    C -- Ya --> E{Peran pengguna}
    E -- Admin --> F[Dashboard Admin]
    E -- Peserta --> G[Dashboard Peserta]
    F --> H[Kelola peserta, ujian, soal, audio]
    H --> I[Publikasikan ujian]
    I --> G
    G --> J[Lihat ujian tersedia]
    J --> K[Backend validasi jadwal dan percobaan]
    K --> L{Boleh mulai atau melanjutkan?}
    L -- Tidak --> M[Tampilkan alasan/status]
    L -- Ya --> N[Masuk ke halaman pengerjaan]
    N --> O[Jawab dan simpan jawaban]
    O --> P{Kirim manual atau waktu habis?}
    P -- Belum --> O
    P -- Ya --> Q[Backend mengunci dan submit]
    Q --> R[Penilaian otomatis/manual]
    R --> S[Hasil ujian]
```

## 2. Alur Admin

### 2.1 Login Admin

1.  Admin membuka halaman login.
2.  Admin memasukkan kredensial.
3.  Frontend mengirim permintaan autentikasi ke backend.
4.  Backend memvalidasi kredensial dan status akun.
5.  Backend mengembalikan sesi/token sesuai mekanisme autentikasi.
6.  Sistem mengarahkan admin ke dashboard.
7.  Setiap permintaan fitur admin kembali divalidasi berdasarkan role di
    backend.

### 2.2 Membuat Ujian

1.  Admin membuka menu **Manajemen Ujian**.
2.  Admin memilih **Buat Ujian**.
3.  Admin mengisi judul, deskripsi/instruksi, jadwal mulai, jadwal
    berakhir, dan durasi.
4.  Admin menentukan pengaturan tambahan, misalnya publikasi hasil dan
    urutan soal.
5.  Frontend mengirim data ke backend.
6.  Backend memvalidasi data dan menyimpan ujian dengan status draft.
7.  Admin memeriksa ringkasan ujian.
8.  Admin mengubah status menjadi terjadwal atau dipublikasikan.
9.  Backend memvalidasi kembali kelengkapan dan menyimpan status
    terbaru.

### 2.3 Membuat Soal Manual

1.  Admin membuka bank soal atau detail ujian.
2.  Admin memilih **Tambah Soal**.
3.  Admin memilih tipe soal.
4.  Admin mengisi teks pertanyaan.
5.  Untuk pilihan ganda, admin menambahkan pilihan dan menentukan kunci.
6.  Admin mengisi bobot/nilai.
7.  Admin menambahkan gambar atau referensi audio jika diperlukan.
8.  Frontend mengirim data ke backend.
9.  Backend memvalidasi tipe soal, pilihan, kunci, bobot, dan media.
10. Soal disimpan dan ditampilkan pada daftar soal.

### 2.4 Impor Soal dari Excel

1.  Admin mengunduh atau menggunakan template Excel yang disediakan.
2.  Admin mengisi data soal sesuai format.
3.  Admin mengunggah file.
4.  Backend membaca dan memvalidasi struktur serta isi file.
5.  Sistem menampilkan pratinjau data dan daftar kesalahan.
6.  Admin memperbaiki file jika ada kesalahan, lalu mengunggah ulang.
7.  Jika pratinjau valid, admin mengonfirmasi impor.
8.  Backend menyimpan soal dan pilihan jawaban.
9.  Sistem menampilkan ringkasan jumlah soal berhasil diimpor.

### 2.5 Mengunggah Audio

1.  Admin membuka menu Audio & Media.
2.  Admin memilih file audio untuk diunggah.
3.  File disimpan di Google Drive.
4.  Sistem menyimpan metadata file dan ID Drive ke tab `Audio`.
5.  Admin menghubungkan audio ke soal yang sesuai.
6.  Backend memvalidasi referensi audio.
7.  Peserta hanya memperoleh akses melalui mekanisme akses yang
    dikendalikan aplikasi.

### 2.6 Memantau Ujian

1.  Admin membuka detail ujian yang sedang berjalan.
2.  Backend mengambil status percobaan peserta.
3.  Dashboard menampilkan status seperti belum mulai, sedang
    mengerjakan, terkirim, kedaluwarsa, atau menunggu koreksi.
4.  Admin dapat membuka detail peserta sesuai hak akses.
5.  Perubahan atau tindakan admin yang memengaruhi hasil dicatat di log.

### 2.7 Koreksi dan Hasil

1.  Admin membuka menu Koreksi Jawaban.
2.  Sistem menampilkan jawaban yang memerlukan penilaian manual.
3.  Admin memeriksa jawaban dan memberi nilai.
4.  Backend memvalidasi rentang nilai dan menyimpan hasil koreksi.
5.  Backend menghitung nilai akhir sesuai aturan.
6.  Admin membuka menu Hasil Ujian.
7.  Admin memfilter, melihat, dan mengekspor hasil.

------------------------------------------------------------------------

## 3. Alur Peserta

### 3.1 Login dan Dashboard

1.  Peserta membuka aplikasi.
2.  Peserta memasukkan kredensial.
3.  Backend memvalidasi akun.
4.  Sistem mengarahkan peserta ke dashboard.
5.  Dashboard menampilkan ujian yang tersedia, terjadwal, sedang
    berlangsung, atau telah selesai sesuai hak peserta.

### 3.2 Memilih Ujian

1.  Peserta membuka daftar ujian.
2.  Peserta memilih ujian.
3.  Sistem menampilkan instruksi, jadwal, durasi, dan aturan.
4.  Peserta menekan tombol mulai.
5.  Frontend meminta backend memvalidasi kelayakan.

### 3.3 Validasi Sebelum Memulai

Backend memeriksa: - Akun peserta aktif. - Ujian telah dipublikasikan. -
Waktu saat ini berada dalam rentang yang diizinkan. - Peserta terdaftar
atau memiliki hak mengikuti ujian. - Belum ada percobaan untuk peserta
dan ujian tersebut, atau sudah ada percobaan aktif yang harus
dilanjutkan. - Percobaan belum terkirim atau kedaluwarsa.

``` mermaid
flowchart TD
    A[Peserta menekan Mulai] --> B[Backend memeriksa akun dan jadwal]
    B --> C{Ada attempt sebelumnya?}
    C -- Tidak --> D{Memenuhi syarat?}
    D -- Tidak --> E[Tolak dan tampilkan alasan]
    D -- Ya --> F[Buat attempt satu kali]
    C -- Ya --> G{Attempt masih aktif?}
    G -- Ya --> H[Resume attempt yang sama]
    G -- Tidak --> I[Tolak mulai ulang]
    F --> J[Ambil deadline dari server]
    H --> J
    J --> K[Tampilkan halaman ujian]
```

### 3.4 Memulai Percobaan

1.  Backend membuat satu record pada `Attempts`.
2.  Backend menyimpan `started_at` dan `deadline_at`.
3.  Backend mengembalikan ID percobaan, waktu server, deadline, dan data
    soal yang boleh ditampilkan.
4.  Frontend menampilkan halaman pengerjaan.
5.  Timer di browser dihitung dari data server, tetapi backend tetap
    menjadi sumber kebenaran.

### 3.5 Menjawab Soal

1.  Peserta membaca soal.
2.  Peserta memilih atau mengisi jawaban.
3.  Frontend mengirim jawaban ke backend.
4.  Backend memvalidasi kepemilikan attempt, status attempt, deadline,
    dan ID soal.
5.  Backend menyimpan jawaban.
6.  Backend mengirim konfirmasi sukses.
7.  Frontend mengubah status soal menjadi **Tersimpan** setelah menerima
    konfirmasi.
8.  Peserta dapat berpindah ke soal lain.

### 3.6 Navigasi Soal

-   Peserta dapat memilih nomor soal dari panel navigasi.
-   Status soal dibedakan menjadi aktif, sudah tersimpan, belum dijawab,
    atau gagal disimpan.
-   Saat peserta berpindah soal, jawaban yang belum dikonfirmasi harus
    diselesaikan atau ditandai dengan jelas.
-   Pada perangkat mobile, navigasi dapat menggunakan panel ringkas atau
    drawer.
-   Status jawaban harus berasal dari data yang telah dikonfirmasi
    backend.

------------------------------------------------------------------------

## 4. Workflow Penyimpanan Jawaban

``` mermaid
flowchart TD
    A[Peserta mengubah jawaban] --> B[Frontend mengirim autosave]
    B --> C[Backend validasi sesi, attempt, status, deadline]
    C --> D{Valid?}
    D -- Tidak --> E[Kirim penolakan]
    E --> F[Tampilkan status gagal/terkunci]
    D -- Ya --> G[Simpan atau perbarui jawaban]
    G --> H{Penyimpanan berhasil?}
    H -- Tidak --> I[Kirim error]
    I --> J[Tampilkan Gagal Disimpan dan opsi retry]
    H -- Ya --> K[Kirim acknowledgement]
    K --> L[Tampilkan Tersimpan]
```

Aturan penting: - Autosave berjalan berkala dan pada tindakan penting
seperti berpindah soal. - UI tidak boleh menampilkan status tersimpan
sebelum menerima acknowledgement. - Retry harus aman dan tidak membuat
duplikasi. - Jika koneksi putus, jawaban lokal yang belum terkonfirmasi
harus dibedakan dari jawaban yang sudah tersimpan di server. - Saat
koneksi pulih, aplikasi dapat mencoba mengirim ulang jawaban selama
attempt masih aktif dan deadline belum lewat. - Backend menolak
perubahan setelah submit atau deadline.

## 5. Workflow Timer

1.  Timer dimulai saat backend membuat attempt.
2.  Backend menyimpan waktu mulai dan deadline.
3.  Frontend meminta atau menerima waktu server dan deadline.
4.  Frontend menampilkan hitung mundur.
5.  Saat halaman di-refresh atau peserta login kembali, frontend meminta
    status attempt terbaru.
6.  Backend menghitung sisa waktu berdasarkan waktu server.
7.  Jika deadline telah lewat, backend mengunci attempt dan menjalankan
    auto-submit.
8.  Frontend menampilkan status ujian telah berakhir.

``` mermaid
flowchart TD
    A[Attempt dibuat oleh backend] --> B[Simpan started_at dan deadline_at]
    B --> C[Frontend menampilkan countdown]
    C --> D{Peserta refresh atau login ulang?}
    D -- Ya --> E[Ambil status attempt dari backend]
    E --> F[Hitung sisa waktu dari server]
    D -- Tidak --> G[Countdown berjalan]
    F --> H{Deadline lewat?}
    G --> H
    H -- Tidak --> C
    H -- Ya --> I[Backend mengunci dan auto-submit]
    I --> J[Tampilkan ujian berakhir]
```

Timer tidak boleh bergantung pada jam perangkat peserta. Mengubah jam
perangkat atau memanipulasi JavaScript tidak boleh memperpanjang waktu.

## 6. Workflow Audio Maksimal Dua Kali

1.  Peserta membuka soal yang memiliki audio.
2.  Frontend meminta izin pemutaran ke backend.
3.  Backend memvalidasi attempt dan status soal.
4.  Backend memeriksa jumlah pemutaran untuk peserta, attempt, dan soal
    tersebut.
5.  Jika jumlah pemutaran masih di bawah dua, backend mencatat pemutaran
    dan memberikan akses audio.
6.  Jika sudah dua kali, backend menolak permintaan berikutnya.
7.  Frontend menampilkan jumlah kesempatan yang tersisa atau pesan batas
    tercapai.

``` mermaid
flowchart TD
    A[Peserta menekan Play] --> B[Request izin ke backend]
    B --> C[Validasi attempt dan soal]
    C --> D{Masih ada kuota?}
    D -- Tidak --> E[Tolak pemutaran]
    D -- Ya --> F[Catat pemutaran di server]
    F --> G[Berikan akses audio]
    G --> H[Putar audio]
```

Ketentuan: - Batas dua kali berlaku per soal per attempt. - Refresh,
logout/login, atau membuka ulang halaman tidak mengembalikan kuota. -
Counter disimpan di backend. - Operasi pemeriksaan dan pencatatan perlu
dibuat aman terhadap permintaan bersamaan agar dua request paralel tidak
melewati batas. - Kegagalan akses media perlu ditangani secara konsisten
agar kuota tidak terpakai secara tidak adil.

## 7. Workflow Pengiriman Ujian

### 7.1 Submit Manual

1.  Peserta menekan tombol **Kirim Ujian**.
2.  Sistem menampilkan ringkasan status soal dan konfirmasi.
3.  Peserta mengonfirmasi pengiriman.
4.  Frontend mengirim permintaan submit ke backend.
5.  Backend memvalidasi attempt dan statusnya.
6.  Backend menyimpan jawaban terakhir yang telah diterima.
7.  Backend mengubah status attempt menjadi submitted dan mengunci
    jawaban.
8.  Backend memulai atau menyelesaikan proses penilaian.
9.  Frontend menampilkan halaman selesai.

### 7.2 Auto-submit

1.  Backend memeriksa apakah deadline sudah lewat ketika menerima
    request terkait attempt.
2.  Proses terjadwal dapat menjadi lapisan tambahan untuk memeriksa
    attempt yang kedaluwarsa.
3.  Backend mengambil jawaban yang telah tersimpan.
4.  Backend mengubah status attempt menjadi submitted/expired sesuai
    model status yang ditetapkan.
5.  Backend mengunci jawaban.
6.  Sistem melakukan penilaian otomatis untuk soal yang dapat dinilai
    otomatis.
7.  Soal manual masuk ke antrean koreksi.
8.  Peserta melihat status ujian berakhir.

``` mermaid
flowchart TD
    A[Submit manual atau deadline tercapai] --> B[Backend validasi status attempt]
    B --> C{Sudah submitted?}
    C -- Ya --> D[Kembalikan status final tanpa submit ulang]
    C -- Tidak --> E[Simpan jawaban terakhir yang valid]
    E --> F[Kunci attempt dan jawaban]
    F --> G[Penilaian otomatis]
    G --> H{Ada soal manual?}
    H -- Ya --> I[Masuk antrean koreksi]
    H -- Tidak --> J[Hitung nilai akhir]
    I --> K[Admin melakukan koreksi]
    K --> J
    J --> L[Simpan hasil]
```

Submit harus idempoten: permintaan submit berulang tidak membuat hasil
atau attempt duplikat.

## 8. Workflow Penilaian

### 8.1 Penilaian Otomatis

1.  Attempt terkunci.
2.  Backend mengambil jawaban dan kunci jawaban dari penyimpanan.
3.  Backend membandingkan jawaban dengan kunci.
4.  Backend menghitung nilai berdasarkan bobot.
5.  Backend menyimpan skor otomatis.

### 8.2 Penilaian Manual

1.  Sistem mengidentifikasi soal yang memerlukan koreksi manual.
2.  Jawaban ditampilkan pada panel koreksi admin.
3.  Admin memberi nilai sesuai rubrik atau rentang nilai.
4.  Backend memvalidasi dan menyimpan nilai.
5.  Perubahan dicatat dalam log.
6.  Sistem menghitung nilai akhir.

## 9. Pemetaan Data Google Sheets

  -----------------------------------------------------------------------
  Tab                     Dipakai dalam alur      Fungsi
  ----------------------- ----------------------- -----------------------
  `Users`                 Login, role, daftar     Menyimpan akun dan
                          peserta                 status pengguna

  `Exams`                 Jadwal, durasi,         Menyimpan konfigurasi
                          publikasi               ujian

  `Questions`             Tampilan dan penilaian  Menyimpan pertanyaan,
                          soal                    tipe, bobot, media

  `Options`               Soal pilihan ganda      Menyimpan opsi jawaban

  `Attempts`              Mulai, resume, timer,   Menyimpan satu
                          submit                  percobaan peserta

  `Answers`               Autosave dan penilaian  Menyimpan jawaban
                                                  peserta

  `Results`               Koreksi dan rekap       Menyimpan nilai
                                                  otomatis/manual dan
                                                  hasil akhir

  `Audio`                 Pemutaran audio         Menyimpan metadata file
                                                  audio

  `ActivityLogs`          Audit                   Menyimpan aktivitas
                                                  penting
  -----------------------------------------------------------------------

Untuk mendukung batas audio, rancangan implementasi dapat menambahkan
tabel/tab khusus penghitung pemutaran atau menyimpan counter terstruktur
yang terhubung dengan attempt dan question. Struktur final harus
menjamin counter dapat diperiksa dan diperbarui secara konsisten.

## 10. Penanganan Kondisi Khusus

  -----------------------------------------------------------------------
  Kondisi                             Perilaku yang diharapkan
  ----------------------------------- -----------------------------------
  Peserta refresh halaman             Ambil attempt yang sama dan
                                      deadline server

  Peserta logout lalu login           Resume attempt yang sama jika masih
                                      aktif

  Internet terputus                   Tampilkan status koneksi dan status
                                      jawaban belum terkonfirmasi

  Autosave gagal                      Tampilkan gagal disimpan dan coba
                                      ulang dengan aman

  Peserta mengirim jawaban setelah    Backend menolak perubahan
  deadline                            

  Peserta menekan Play audio ketiga   Backend menolak pemutaran
  kali                                

  Peserta membuka dua tab             Kedua tab mengacu pada attempt yang
                                      sama; backend mencegah konflik dan
                                      pelanggaran aturan

  Peserta mencoba mulai ujian kedua   Backend menolak percobaan baru
  kali                                

  Peserta submit dua kali             Backend mengembalikan status final
                                      tanpa membuat submit ganda

  Waktu habis                         Backend mengunci dan auto-submit
                                      jawaban yang tersimpan

  Admin mengubah soal saat ujian      Perubahan tidak boleh mengubah
  berlangsung                         konteks attempt aktif secara tidak
                                      sengaja

  Google Sheets/Apps Script gagal     Tampilkan kegagalan yang jelas;
                                      jangan mengklaim jawaban tersimpan
  -----------------------------------------------------------------------

## 11. Status yang Ditampilkan pada Antarmuka

### Status soal

-   **Aktif:** soal yang sedang dibuka.
-   **Tersimpan:** jawaban telah dikonfirmasi backend.
-   **Belum dijawab:** belum ada jawaban yang tersimpan.
-   **Menyimpan:** permintaan penyimpanan sedang berlangsung.
-   **Gagal disimpan:** backend belum mengonfirmasi penyimpanan.

### Status attempt

-   Belum dimulai.
-   Sedang berlangsung.
-   Submitted.
-   Kedaluwarsa/auto-submitted.
-   Menunggu koreksi.
-   Selesai/dinilai.

Label akhir dapat disesuaikan dengan model status teknis, tetapi harus
konsisten di seluruh halaman.

## 12. Checklist Pengujian Sebelum Peluncuran

### Akun dan akses

-   [ ] Login admin berhasil.
-   [ ] Login peserta berhasil.
-   [ ] Peserta tidak dapat mengakses endpoint admin.
-   [ ] Peserta tidak dapat melihat jawaban atau nilai peserta lain.

### Pembuatan ujian dan soal

-   [ ] Admin dapat membuat ujian.
-   [ ] Jadwal dan durasi tervalidasi.
-   [ ] Soal manual dapat dibuat.
-   [ ] Impor Excel menampilkan pratinjau dan kesalahan.
-   [ ] Kunci dan bobot tersimpan benar.
-   [ ] Audio dan gambar terhubung ke soal yang tepat.

### Percobaan dan timer

-   [ ] Peserta yang memenuhi syarat dapat mulai.
-   [ ] Percobaan kedua ditolak.
-   [ ] Refresh tidak mengatur ulang timer.
-   [ ] Logout/login melanjutkan attempt yang sama.
-   [ ] Deadline ditegakkan oleh backend.
-   [ ] Auto-submit mengunci attempt.

### Jawaban

-   [ ] Autosave berhasil.
-   [ ] Status tersimpan hanya muncul setelah acknowledgement.
-   [ ] Kegagalan simpan ditampilkan.
-   [ ] Retry tidak menggandakan data.
-   [ ] Jawaban tidak dapat diubah setelah submit.

### Audio

-   [ ] Audio dapat diputar sesuai izin.
-   [ ] Pemutaran ketiga ditolak.
-   [ ] Refresh tidak mereset counter.
-   [ ] Request paralel tidak melewati batas dua kali.

### Penilaian dan hasil

-   [ ] Pilihan ganda dinilai otomatis.
-   [ ] Soal manual masuk antrean koreksi.
-   [ ] Nilai akhir dihitung benar.
-   [ ] Hasil dapat difilter dan diekspor.

### Beban dan pemulihan

-   [ ] Uji 50 peserta simultan dilakukan.
-   [ ] Autosave massal diuji.
-   [ ] Submit massal diuji.
-   [ ] Gangguan koneksi dan layanan diuji.
-   [ ] Backup dan pemulihan data diuji.

## 13. Catatan Implementasi Teknis

-   Gunakan ID unik untuk semua entitas; jangan mengandalkan nomor baris
    Google Sheets sebagai ID.
-   Gunakan validasi backend untuk setiap operasi sensitif.
-   Terapkan operasi idempoten untuk autosave dan submit.
-   Pertimbangkan locking pada operasi yang memperbarui attempt atau
    counter audio.
-   Jangan mengirim kunci jawaban ke frontend peserta.
-   Hindari membagikan spreadsheet atau folder Drive secara publik.
-   Rencanakan mekanisme backup dan pemantauan kuota.
-   Uji beban dengan pola penggunaan realistis, bukan hanya request
    sederhana.
-   Google Sheets dan Apps Script memiliki batas kuota dan konkurensi;
    target 50 peserta simultan harus dibuktikan melalui pengujian.
-   Jika kebutuhan transaksi dan reliabilitas meningkat, evaluasi
    migrasi ke PostgreSQL atau basis data transaksional sejenis.

------------------------------------------------------------------------

Dokumen workflow ini menjelaskan perilaku sistem yang diharapkan. Detail
implementasi endpoint, struktur kolom final, dan mekanisme autentikasi
perlu diselesaikan pada tahap desain teknis.
