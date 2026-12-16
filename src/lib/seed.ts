import { hashPassword } from "./auth";
import type { DatabaseSchema } from "./types";

/**
 * Generate a short valid WAV audio buffer (sine tone chime) encoded as base64
 * so built-in audio questions work offline and on Vercel without external CDN dependencies.
 */
function generateSampleWavBase64(freqHz = 523.25, durationSec = 2.0): string {
  const sampleRate = 8000;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = Buffer.alloc(44 + numSamples * 2);

  // RIFF header
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    // Gentle two-tone academic bell chime with fade-out
    const tone = i < numSamples / 2 ? freqHz : freqHz * 1.25;
    const envelope = Math.max(0, 1 - (i % (numSamples / 2)) / (numSamples / 2));
    const sample = Math.sin(2 * Math.PI * tone * t) * 0.35 * envelope;
    buffer.writeInt16LE(Math.floor(sample * 32767), 44 + i * 2);
  }

  return buffer.toString("base64");
}

export function createSeedDatabase(): DatabaseSchema {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
  const sevenDaysLater = new Date(
    now.getTime() + 7 * 24 * 60 * 60 * 1000
  ).toISOString();
  const twoDaysAgo = new Date(
    now.getTime() - 2 * 24 * 60 * 60 * 1000
  ).toISOString();
  const oneDayAgo = new Date(
    now.getTime() - 1 * 24 * 60 * 60 * 1000
  ).toISOString();

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@nalar.ac.id").trim().toLowerCase();
  const adminUsername = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
  const adminName = (process.env.ADMIN_NAME || "Administrator NALAR").trim();
  const adminHash = hashPassword(process.env.ADMIN_PASSWORD || "admin123");
  const pesertaHash = hashPassword("peserta123");

  return {
    users: [
      {
        user_id: "USR-ADM-001",
        name: adminName,
        username: adminUsername,
        email: adminEmail,
        password_hash: adminHash,
        role: "admin",
        status: "active",
        created_at: twoDaysAgo,
        updated_at: twoDaysAgo,
      },
      {
        user_id: "USR-PST-001",
        name: "Budi Santoso",
        username: "peserta1",
        email: "budi.santoso@nalar.ac.id",
        password_hash: pesertaHash,
        role: "peserta",
        status: "active",
        created_at: twoDaysAgo,
        updated_at: twoDaysAgo,
      },
      {
        user_id: "USR-PST-002",
        name: "Siti Aminah",
        username: "peserta2",
        email: "siti.aminah@nalar.ac.id",
        password_hash: pesertaHash,
        role: "peserta",
        status: "active",
        created_at: twoDaysAgo,
        updated_at: twoDaysAgo,
      },
      {
        user_id: "USR-PST-003",
        name: "Andi Wijaya",
        username: "peserta3",
        email: "andi.wijaya@nalar.ac.id",
        password_hash: pesertaHash,
        role: "peserta",
        status: "inactive",
        created_at: twoDaysAgo,
        updated_at: twoDaysAgo,
      },
    ],
    exams: [
      {
        exam_id: "EXM-2026-01",
        title: "Evaluasi Kompetensi Bahasa & Penalaran Akademik",
        description:
          "Ujian komprehensif meliputi pemahaman bacaan, analisis audio menyimak, interpretasi data visual, dan esai argumentatif.",
        instructions:
          "1. Ujian hanya dapat dikerjakan satu kali percobaan.\n2. Soal berbasis audio hanya dapat diputar maksimal 2 kali.\n3. Timer berjalan berdasarkan waktu server dan tetap berjalan jika halaman ditutup.\n4. Pastikan status jawaban menunjukkan 'Tersimpan' sebelum berpindah soal.",
        start_at: oneHourAgo,
        end_at: sevenDaysLater,
        duration_minutes: 45,
        status: "published",
        publish_results: true,
        show_discussion: false,
        shuffle_questions: false,
        passing_score: 70,
        created_at: twoDaysAgo,
        updated_at: oneHourAgo,
      },
      {
        exam_id: "EXM-2026-02",
        title: "Simulasi Literasi Kuantitatif & Logika",
        description:
          "Ujian pengukur kemampuan logika deduktif dan penalaran numerik dasar.",
        instructions:
          "Kerjakan seluruh soal dengan teliti. Tidak ada pengurangan nilai untuk jawaban salah.",
        start_at: twoDaysAgo,
        end_at: oneDayAgo,
        duration_minutes: 30,
        status: "finished",
        publish_results: true,
        show_discussion: true,
        shuffle_questions: false,
        passing_score: 75,
        created_at: twoDaysAgo,
        updated_at: oneDayAgo,
      },
    ],
    audio_media: [
      {
        audio_id: "AUD-001",
        drive_file_id: "1NalarDemoAudioListening01",
        file_name: "rekaman-kuliah-ekologi-01.wav",
        mime_type: "audio/wav",
        size_bytes: 32044,
        duration_seconds: 2,
        data_base64: generateSampleWavBase64(523.25, 2.0),
        uploaded_at: twoDaysAgo,
      },
    ],
    questions: [
      {
        question_id: "QST-001",
        exam_id: "EXM-2026-01",
        type: "pg",
        question_text:
          "Dalam penulisan karya ilmiah, fungsi utama tinjauan pustaka adalah untuk...",
        media_id: null,
        image_url: null,
        correct_option_id: "OPT-001-B",
        weight: 20,
        order: 1,
        active: true,
        explanation:
          "Tinjauan pustaka memetakan penelitian terdahulu untuk menemukan celah riset (research gap) dan landasan teori.",
        created_at: twoDaysAgo,
      },
      {
        question_id: "QST-002",
        exam_id: "EXM-2026-01",
        type: "pg_audio",
        question_text:
          "Dengarkan rekaman audio berikut dengan saksama (maksimal 2 kali pemutaran). Manakah pernyataan yang paling tepat menggambarkan nada sinyal akademik pada rekaman?",
        media_id: "AUD-001",
        image_url: null,
        correct_option_id: "OPT-002-A",
        weight: 25,
        order: 2,
        active: true,
        explanation:
          "Rekaman terdiri dari dua nada harmonis naik (interval kuart/terts) sebagai penanda transisi bagian menyimak.",
        created_at: twoDaysAgo,
      },
      {
        question_id: "QST-003",
        exam_id: "EXM-2026-01",
        type: "pg_image",
        question_text:
          "Perhatikan diagram alur verifikasi server berikut. Mengapa validasi deadline harus dilakukan di backend, bukan hanya di browser?",
        media_id: null,
        image_url:
          "data:image/svg+xml;utf8," +
          encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="180" viewBox="0 0 640 180">
              <rect width="640" height="180" fill="#FFFFFF" stroke="#DCE5DD" stroke-width="2"/>
              <rect x="28" y="55" width="150" height="70" rx="6" fill="#EAF0EA" stroke="#103D2E" stroke-width="1.5"/>
              <text x="103" y="86" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="600" fill="#183D30">Browser Peserta</text>
              <text x="103" y="106" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#52645A">Tampilan Countdown</text>
              <line x1="178" y1="90" x2="238" y2="90" stroke="#103D2E" stroke-width="2"/>
              <polygon points="238,85 248,90 238,95" fill="#103D2E"/>
              <rect x="248" y="55" width="170" height="70" rx="6" fill="#103D2E"/>
              <text x="333" y="86" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="600" fill="#FFFFFF">Server API NALAR</text>
              <text x="333" y="106" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#DCE5DD">Cek deadline_at &amp; Kunci</text>
              <line x1="418" y1="90" x2="470" y2="90" stroke="#103D2E" stroke-width="2"/>
              <polygon points="470,85 480,90 470,95" fill="#103D2E"/>
              <rect x="480" y="55" width="132" height="70" rx="6" fill="#EAF0EA" stroke="#24734D" stroke-width="1.5"/>
              <text x="546" y="86" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="600" fill="#24734D">Basis Data</text>
              <text x="546" y="106" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#52645A">Simpan Idempoten</text>
            </svg>`
          ),
        correct_option_id: "OPT-003-C",
        weight: 25,
        order: 3,
        active: true,
        explanation:
          "Jam perangkat di sisi klien dapat dimanipulasi oleh pengguna, sehingga server harus menjadi satu-satunya sumber kebenaran waktu.",
        created_at: twoDaysAgo,
      },
      {
        question_id: "QST-004",
        exam_id: "EXM-2026-01",
        type: "essay",
        question_text:
          "Jelaskan secara singkat (2–4 kalimat) mengapa penyimpanan jawaban secara berkala (autosave) dengan konfirmasi server penting untuk menjaga keadilan ujian daring.",
        media_id: null,
        image_url: null,
        correct_option_id: null,
        weight: 30,
        order: 4,
        active: true,
        explanation: "Dinilai manual oleh Admin berdasarkan kelengkapan argumen.",
        created_at: twoDaysAgo,
      },
      {
        question_id: "QST-005",
        exam_id: "EXM-2026-02",
        type: "pg",
        question_text:
          "Jika semua peneliti adalah pembaca kritis, dan sebagian pembaca kritis adalah penulis jurnal, maka simpulan yang paling tepat adalah...",
        media_id: null,
        image_url: null,
        correct_option_id: "OPT-005-B",
        weight: 50,
        order: 1,
        active: true,
        explanation:
          "Tidak dapat dipastikan semua peneliti adalah penulis jurnal karena hanya sebagian pembaca kritis yang menjadi penulis jurnal.",
        created_at: twoDaysAgo,
      },
      {
        question_id: "QST-006",
        exam_id: "EXM-2026-02",
        type: "pg",
        question_text:
          "Sebuah ujian berdurasi 90 menit dimulai pukul 08:15 WIB. Jika peserta mengalami pemutusan koneksi selama 10 menit tanpa perpanjangan waktu, pukul berapakah batas akhir server?",
        media_id: null,
        image_url: null,
        correct_option_id: "OPT-006-A",
        weight: 50,
        order: 2,
        active: true,
        explanation: "08:15 + 90 menit = 09:45 WIB.",
        created_at: twoDaysAgo,
      },
    ],
    options: [
      {
        option_id: "OPT-001-A",
        question_id: "QST-001",
        option_text: "Mengganti seluruh data primer dengan kutipan artikel berita",
        option_order: 1,
      },
      {
        option_id: "OPT-001-B",
        question_id: "QST-001",
        option_text:
          "Memetakan penelitian terdahulu dan menetapkan landasan teori serta celah riset",
        option_order: 2,
      },
      {
        option_id: "OPT-001-C",
        question_id: "QST-001",
        option_text: "Memperbanyak jumlah halaman agar memenuhi syarat minimal",
        option_order: 3,
      },
      {
        option_id: "OPT-001-D",
        question_id: "QST-001",
        option_text: "Menghindari penggunaan metode penelitian kuantitatif",
        option_order: 4,
      },
      {
        option_id: "OPT-002-A",
        question_id: "QST-002",
        option_text: "Dua nada chime menanjak yang bersih dan terukur",
        option_order: 1,
      },
      {
        option_id: "OPT-002-B",
        question_id: "QST-002",
        option_text: "Suara derau statis tanpa perubahan frekuensi",
        option_order: 2,
      },
      {
        option_id: "OPT-002-C",
        question_id: "QST-002",
        option_text: "Percakapan cepat dua orang dalam bahasa asing",
        option_order: 3,
      },
      {
        option_id: "OPT-002-D",
        question_id: "QST-002",
        option_text: "Rekaman hening tanpa sinyal audio sama sekali",
        option_order: 4,
      },
      {
        option_id: "OPT-003-A",
        question_id: "QST-003",
        option_text: "Agar tampilan timer memiliki animasi yang lebih halus",
        option_order: 1,
      },
      {
        option_id: "OPT-003-B",
        question_id: "QST-003",
        option_text: "Karena browser tidak mendukung perhitungan detik",
        option_order: 2,
      },
      {
        option_id: "OPT-003-C",
        question_id: "QST-003",
        option_text:
          "Karena jam perangkat dan skrip di browser dapat dimanipulasi oleh peserta",
        option_order: 3,
      },
      {
        option_id: "OPT-003-D",
        question_id: "QST-003",
        option_text: "Supaya peserta dapat mereset timer saat refresh halaman",
        option_order: 4,
      },
      {
        option_id: "OPT-005-A",
        question_id: "QST-005",
        option_text: "Semua peneliti pasti merupakan penulis jurnal",
        option_order: 1,
      },
      {
        option_id: "OPT-005-B",
        question_id: "QST-005",
        option_text:
          "Sebagian pembaca kritis adalah peneliti yang mungkin menulis jurnal",
        option_order: 2,
      },
      {
        option_id: "OPT-005-C",
        question_id: "QST-005",
        option_text: "Tidak ada peneliti yang menjadi pembaca kritis",
        option_order: 3,
      },
      {
        option_id: "OPT-005-D",
        question_id: "QST-005",
        option_text: "Semua penulis jurnal bukan peneliti",
        option_order: 4,
      },
      {
        option_id: "OPT-006-A",
        question_id: "QST-006",
        option_text: "09:45 WIB",
        option_order: 1,
      },
      {
        option_id: "OPT-006-B",
        question_id: "QST-006",
        option_text: "09:55 WIB",
        option_order: 2,
      },
      {
        option_id: "OPT-006-C",
        question_id: "QST-006",
        option_text: "09:35 WIB",
        option_order: 3,
      },
      {
        option_id: "OPT-006-D",
        question_id: "QST-006",
        option_text: "10:00 WIB",
        option_order: 4,
      },
    ],
    attempts: [
      {
        attempt_id: "ATT-DEMO-001",
        exam_id: "EXM-2026-02",
        user_id: "USR-PST-001",
        started_at: twoDaysAgo,
        deadline_at: oneDayAgo,
        status: "graded",
        submitted_at: oneDayAgo,
        question_order: ["QST-005", "QST-006"],
      },
    ],
    answers: [
      {
        answer_id: "ANS-DEMO-001",
        attempt_id: "ATT-DEMO-001",
        question_id: "QST-005",
        answer_value: "OPT-005-B",
        saved_at: oneDayAgo,
        manual_score: null,
        manual_note: null,
        graded_by: null,
        graded_at: null,
      },
      {
        answer_id: "ANS-DEMO-002",
        attempt_id: "ATT-DEMO-001",
        question_id: "QST-006",
        answer_value: "OPT-006-A",
        saved_at: oneDayAgo,
        manual_score: null,
        manual_note: null,
        graded_by: null,
        graded_at: null,
      },
    ],
    audio_counters: [],
    results: [
      {
        result_id: "RES-DEMO-001",
        attempt_id: "ATT-DEMO-001",
        exam_id: "EXM-2026-02",
        user_id: "USR-PST-001",
        correct_count: 2,
        wrong_count: 0,
        empty_count: 0,
        auto_score: 100,
        manual_score: 0,
        max_score: 100,
        final_score: 100,
        status: "graded",
        calculated_at: oneDayAgo,
      },
    ],
    activity_logs: [
      {
        log_id: "LOG-001",
        actor_id: "USR-ADM-001",
        actor_name: "Dr. Ratna Kusuma",
        actor_role: "admin",
        action: "EXAM_PUBLISHED",
        object_type: "exam",
        object_id: "EXM-2026-01",
        detail: "Ujian Evaluasi Kompetensi Bahasa & Penalaran Akademik dipublikasikan",
        server_timestamp: oneHourAgo,
      },
      {
        log_id: "LOG-002",
        actor_id: "USR-PST-001",
        actor_name: "Budi Santoso",
        actor_role: "peserta",
        action: "ATTEMPT_SUBMITTED",
        object_type: "attempt",
        object_id: "ATT-DEMO-001",
        detail: "Ujian Simulasi Literasi Kuantitatif & Logika dikumpulkan",
        server_timestamp: oneDayAgo,
      },
    ],
    settings: {
      institution_name: "NALAR Examination Platform",
      platform_subtitle: "Sistem Ujian Online Terintegrasi",
      default_max_audio_plays: 2,
      autosave_interval_seconds: 15,
      apps_script_url: process.env.APPS_SCRIPT_URL || "",
    },
  };
}
