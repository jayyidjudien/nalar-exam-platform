"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Volume2,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  WifiOff,
  Grid,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface ExamQuestion {
  question_id: string;
  type: "pg" | "pg_audio" | "pg_image" | "essay";
  question_text: string;
  has_audio: boolean;
  image_url: string | null;
  weight: number;
  options: Array<{
    option_id: string;
    option_text: string;
    option_order: number;
  }>;
  saved_answer: string;
  saved_at: string | null;
  audio_plays_used: number;
  audio_plays_remaining: number;
  max_audio_plays: number;
}

type SaveState = "idle" | "saving" | "saved" | "error";

export default function ExamExecutionPage() {
  const params = useParams<{ examId: string }>();
  const router = useRouter();
  const examId = params.examId;

  const [loading, setLoading] = useState(true);
  const [blockError, setBlockError] = useState("");
  const [examTitle, setExamTitle] = useState("");
  const [attemptId, setAttemptId] = useState("");
  const [deadlineMs, setDeadlineMs] = useState<number>(0);
  const [serverOffsetMs, setServerOffsetMs] = useState<number>(0);
  const [remainingSec, setRemainingSec] = useState<number>(0);

  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);

  // Local draft answers vs server-confirmed answers
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confirmedAnswers, setConfirmedAnswers] = useState<Record<string, string>>({});
  const [saveStates, setSaveStates] = useState<Record<string, SaveState>>({});

  // Audio playback
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioError, setAudioError] = useState("");

  // Modals & mobile nav
  const [showNavDrawer, setShowNavDrawer] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  const autoSubmittedRef = useRef(false);

  // Network status listener
  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  // Initialize / resume attempt from backend
  useEffect(() => {
    let active = true;
    async function initAttempt() {
      try {
        const res = await fetch(`/api/peserta/exams/${examId}/start`, {
          method: "POST",
        });
        const data = await res.json();
        if (!active) return;

        if (!res.ok) {
          if (res.status === 401) {
            router.replace("/");
            return;
          }
          setBlockError(data.error || "Tidak dapat memulai ujian.");
          setLoading(false);
          return;
        }

        const srvNow = new Date(data.server_time).getTime();
        const dlMs = new Date(data.attempt.deadline_at).getTime();
        const offset = srvNow - Date.now();

        setExamTitle(data.exam.title);
        setAttemptId(data.attempt.attempt_id);
        setDeadlineMs(dlMs);
        setServerOffsetMs(offset);
        setRemainingSec(Math.max(0, Math.floor((dlMs - srvNow) / 1000)));

        const qList: ExamQuestion[] = data.questions || [];
        setQuestions(qList);

        const initialAns: Record<string, string> = {};
        const initialConfirmed: Record<string, string> = {};
        const initialStates: Record<string, SaveState> = {};

        qList.forEach((q) => {
          initialAns[q.question_id] = q.saved_answer || "";
          if (q.saved_answer) {
            initialConfirmed[q.question_id] = q.saved_answer;
            initialStates[q.question_id] = "saved";
          } else {
            initialStates[q.question_id] = "idle";
          }
        });

        setAnswers(initialAns);
        setConfirmedAnswers(initialConfirmed);
        setSaveStates(initialStates);
        setLoading(false);
      } catch {
        if (active) {
          setBlockError("Gagal terhubung ke server ujian.");
          setLoading(false);
        }
      }
    }
    initAttempt();
    return () => {
      active = false;
    };
  }, [examId, router]);

  const handleFinalSubmit = useCallback(
    async (isAuto = false) => {
      if (!attemptId || submitting) return;
      setSubmitting(true);
      try {
        await fetch(`/api/peserta/attempts/${attemptId}/submit`, {
          method: "POST",
        });
        router.replace(`/peserta/hasil/${attemptId}`);
      } catch {
        if (!isAuto) {
          setSubmitting(false);
        }
      }
    },
    [attemptId, router, submitting]
  );

  // Server-synced countdown timer
  useEffect(() => {
    if (!deadlineMs || loading || blockError) return;
    const interval = setInterval(() => {
      const serverNow = Date.now() + serverOffsetMs;
      const diffSec = Math.max(0, Math.floor((deadlineMs - serverNow) / 1000));
      setRemainingSec(diffSec);
      if (diffSec <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        handleFinalSubmit(true);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [deadlineMs, serverOffsetMs, loading, blockError, handleFinalSubmit]);

  // Save answer to backend (must await server acknowledgement)
  const saveAnswerToServer = useCallback(
    async (questionId: string, value: string) => {
      if (!attemptId) return;
      setSaveStates((prev) => ({ ...prev, [questionId]: "saving" }));
      try {
        const res = await fetch(`/api/peserta/attempts/${attemptId}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question_id: questionId,
            answer_value: value,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (data.locked) {
            router.replace(`/peserta/hasil/${attemptId}`);
            return;
          }
          setSaveStates((prev) => ({ ...prev, [questionId]: "error" }));
          return;
        }
        setConfirmedAnswers((prev) => ({ ...prev, [questionId]: value }));
        setSaveStates((prev) => ({ ...prev, [questionId]: "saved" }));
      } catch {
        setSaveStates((prev) => ({ ...prev, [questionId]: "error" }));
      }
    },
    [attemptId, router]
  );

  function handleSelectOption(questionId: string, optionId: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    saveAnswerToServer(questionId, optionId);
  }

  function handleEssayChange(questionId: string, text: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: text }));
    setSaveStates((prev) => ({ ...prev, [questionId]: "idle" }));
  }

  // Periodic autosave for essay if dirty
  useEffect(() => {
    const q = questions[currentIdx];
    if (!q || q.type !== "essay") return;
    const draft = answers[q.question_id] ?? "";
    const confirmed = confirmedAnswers[q.question_id] ?? "";
    if (draft === confirmed) return;

    const timer = setTimeout(() => {
      saveAnswerToServer(q.question_id, draft);
    }, 1200);
    return () => clearTimeout(timer);
  }, [answers, confirmedAnswers, currentIdx, questions, saveAnswerToServer]);

  async function handlePlayAudio(q: ExamQuestion) {
    if (!attemptId || audioLoading || audioPlaying) return;
    setAudioError("");
    setAudioLoading(true);
    try {
      const res = await fetch(
        `/api/peserta/attempts/${attemptId}/audio/${q.question_id}`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        setAudioError(data.error || "Gagal memutar audio.");
        setQuestions((prev) =>
          prev.map((item) =>
            item.question_id === q.question_id
              ? {
                  ...item,
                  audio_plays_used: data.plays_used ?? item.audio_plays_used,
                  audio_plays_remaining:
                    data.plays_remaining ?? item.audio_plays_remaining,
                }
              : item
          )
        );
        setAudioLoading(false);
        return;
      }

      setQuestions((prev) =>
        prev.map((item) =>
          item.question_id === q.question_id
            ? {
                ...item,
                audio_plays_used: data.plays_used,
                audio_plays_remaining: data.plays_remaining,
              }
            : item
        )
      );

      if (audioRef.current) {
        audioRef.current.src = data.stream_url;
        setAudioPlaying(true);
        await audioRef.current.play();
      }
      setAudioLoading(false);
    } catch {
      setAudioError("Gagal memuat berkas audio. Periksa koneksi Anda.");
      setAudioLoading(false);
      setAudioPlaying(false);
    }
  }

  function formatTimer(sec: number) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const pad = (n: number) => String(n).padStart(2, "0");
    return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-sm text-[#52645A]">
        Menyiapkan sesi ujian dari server...
      </div>
    );
  }

  if (blockError) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="max-w-md w-full border border-[#DCE5DD] rounded-md p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#B42318] font-semibold text-base">
            <AlertTriangle size={18} />
            Tidak Dapat Membuka Ujian
          </div>
          <p className="text-sm text-[#52645A]">{blockError}</p>
          <Link
            href="/peserta"
            className="inline-flex h-10 px-4 rounded bg-[#103D2E] text-white text-sm font-medium items-center"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIdx];
  const currentSaveState = currentQ
    ? saveStates[currentQ.question_id] || "idle"
    : "idle";
  const answeredCount = questions.filter(
    (q) => (confirmedAnswers[q.question_id] || "").trim() !== ""
  ).length;
  const isTimeLow = remainingSec > 0 && remainingSec <= 300;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <audio
        ref={audioRef}
        onEnded={() => setAudioPlaying(false)}
        onError={() => {
          setAudioPlaying(false);
          setAudioError("Pemutaran audio terhenti karena gangguan jaringan.");
        }}
        className="hidden"
      />

      {/* Distraction-free Sticky Exam Header */}
      <header className="sticky top-0 z-30 border-b border-[#DCE5DD] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#103D2E]">
              NALAR Ujian
            </div>
            <h1 className="text-sm sm:text-base font-semibold text-[#183D30] truncate">
              {examTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isOffline && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded bg-[#B42318]/10 text-[#B42318] font-medium">
                <WifiOff size={13} />
                Koneksi terputus
              </span>
            )}

            {/* Server Timer */}
            <div
              className={`px-3.5 py-1.5 rounded border text-sm font-semibold tabular-nums ${
                isTimeLow
                  ? "border-[#B7791F] bg-[#B7791F]/10 text-[#B7791F]"
                  : "border-[#DCE5DD] bg-[#EAF0EA]/60 text-[#183D30]"
              }`}
              title={
                isTimeLow
                  ? "Waktu ujian hampir habis"
                  : "Sisa waktu berdasarkan server"
              }
            >
              {formatTimer(remainingSec)}
            </div>

            <button
              type="button"
              onClick={() => setShowNavDrawer(true)}
              className="lg:hidden h-9 px-3 rounded border border-[#DCE5DD] text-xs font-medium text-[#183D30] inline-flex items-center gap-1.5"
            >
              <Grid size={14} />
              Soal ({answeredCount}/{questions.length})
            </button>
          </div>
        </div>
        {isTimeLow && (
          <div className="bg-[#B7791F]/10 border-t border-[#B7791F]/30 px-4 py-1.5 text-center text-xs font-medium text-[#B7791F]">
            Waktu ujian hampir habis. Jawaban akan dikirim otomatis saat waktu
            berakhir.
          </div>
        )}
      </header>

      {/* Main Exam Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Question Area (8 cols) */}
        <section className="lg:col-span-8 space-y-6">
          {currentQ && (
            <>
              {/* Question Header & Save Status */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE5DD] pb-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center px-3 py-1 rounded bg-[#103D2E] text-white text-xs font-semibold tabular-nums">
                    Soal {currentIdx + 1} dari {questions.length}
                  </span>
                  <span className="text-xs text-[#52645A] tabular-nums">
                    Bobot: {currentQ.weight}
                  </span>
                </div>

                {/* Server Confirmation Status */}
                <div className="text-xs font-medium">
                  {currentSaveState === "saving" && (
                    <span className="inline-flex items-center gap-1.5 text-[#68756C]">
                      <Loader2 size={13} className="animate-spin" />
                      Menyimpan jawaban...
                    </span>
                  )}
                  {currentSaveState === "saved" && (
                    <span className="inline-flex items-center gap-1.5 text-[#24734D]">
                      <CheckCircle2 size={14} />
                      Jawaban berhasil disimpan
                    </span>
                  )}
                  {currentSaveState === "error" && (
                    <button
                      type="button"
                      onClick={() =>
                        saveAnswerToServer(
                          currentQ.question_id,
                          answers[currentQ.question_id] || ""
                        )
                      }
                      className="inline-flex items-center gap-1.5 text-[#B42318] underline cursor-pointer"
                    >
                      <AlertTriangle size={13} />
                      Jawaban belum tersimpan. Coba lagi
                    </button>
                  )}
                </div>
              </div>

              {/* Question Body */}
              <div className="text-base sm:text-[17px] text-[#183D30] leading-relaxed whitespace-pre-line">
                {currentQ.question_text}
              </div>

              {/* Image if present */}
              {currentQ.image_url && (
                <div className="border border-[#DCE5DD] rounded-md p-3 bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentQ.image_url}
                    alt={`Ilustrasi soal nomor ${currentIdx + 1}`}
                    className="max-w-full h-auto mx-auto"
                  />
                </div>
              )}

              {/* Audio Player Component (Max 2 Plays) */}
              {currentQ.has_audio && (
                <div className="border border-[#DCE5DD] rounded-md p-4 bg-[#EAF0EA]/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={
                          currentQ.audio_plays_remaining <= 0 ||
                          audioLoading ||
                          audioPlaying
                        }
                        onClick={() => handlePlayAudio(currentQ)}
                        className="h-10 px-4 rounded bg-[#103D2E] hover:bg-[#183D30] disabled:bg-[#68756C]/40 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Volume2 size={16} />
                        {audioLoading
                          ? "Memuat audio..."
                          : audioPlaying
                            ? "Sedang diputar..."
                            : "Putar Audio"}
                      </button>
                      <span className="text-xs font-medium text-[#183D30] tabular-nums">
                        Kesempatan tersisa:{" "}
                        <strong>{currentQ.audio_plays_remaining}</strong> dari{" "}
                        {currentQ.max_audio_plays}
                      </span>
                    </div>
                  </div>
                  {currentQ.audio_plays_remaining <= 0 && (
                    <p className="text-xs text-[#68756C]">
                      Batas pemutaran audio tercapai untuk soal ini.
                    </p>
                  )}
                  {audioError && (
                    <p className="text-xs text-[#B42318]">{audioError}</p>
                  )}
                </div>
              )}

              {/* Options or Essay Input */}
              {currentQ.type === "essay" ? (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#52645A]">
                    Jawaban Esai Anda (tersimpan otomatis saat berhenti mengetik)
                  </label>
                  <textarea
                    rows={6}
                    value={answers[currentQ.question_id] || ""}
                    onChange={(e) =>
                      handleEssayChange(currentQ.question_id, e.target.value)
                    }
                    placeholder="Tuliskan jawaban Anda dengan jelas di sini..."
                    className="w-full p-4 rounded-md border border-[#DCE5DD] text-sm text-[#183D30] leading-relaxed focus:border-[#103D2E] focus:outline-none"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  {currentQ.options.map((opt, oIdx) => {
                    const selected =
                      answers[currentQ.question_id] === opt.option_id;
                    return (
                      <button
                        key={opt.option_id}
                        type="button"
                        onClick={() =>
                          handleSelectOption(currentQ.question_id, opt.option_id)
                        }
                        className={`w-full text-left p-4 rounded-md border transition-colors flex items-start gap-3.5 cursor-pointer ${
                          selected
                            ? "border-[#103D2E] bg-[#EAF0EA]/70 text-[#183D30]"
                            : "border-[#DCE5DD] bg-white hover:border-[#52645A] text-[#183D30]"
                        }`}
                      >
                        <span
                          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border text-xs font-semibold ${
                            selected
                              ? "border-[#103D2E] bg-[#103D2E] text-white"
                              : "border-[#DCE5DD] text-[#52645A]"
                          }`}
                        >
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <span className="text-sm sm:text-[15px] leading-relaxed pt-0.5">
                          {opt.option_text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Bottom Navigation */}
              <div className="pt-4 border-t border-[#DCE5DD] flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="h-11 px-4 rounded border border-[#DCE5DD] disabled:opacity-40 text-sm font-medium text-[#183D30] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft size={16} />
                  Sebelumnya
                </button>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIdx((i) =>
                        Math.min(questions.length - 1, i + 1)
                      )
                    }
                    className="h-11 px-5 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Berikutnya
                    <ChevronRight size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(true)}
                    className="h-11 px-6 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium cursor-pointer"
                  >
                    Kirim Ujian
                  </button>
                )}
              </div>
            </>
          )}
        </section>

        {/* Desktop Question Navigation Panel (4 cols) */}
        <aside className="hidden lg:block lg:col-span-4">
          <div className="sticky top-24 border border-[#DCE5DD] rounded-md p-5 bg-white space-y-5">
            <div className="flex items-center justify-between border-b border-[#DCE5DD] pb-3">
              <h2 className="text-sm font-semibold text-[#183D30]">
                Navigasi Soal
              </h2>
              <span className="text-xs text-[#52645A] tabular-nums">
                {answeredCount}/{questions.length} tersimpan
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isActive = idx === currentIdx;
                const state = saveStates[q.question_id];
                const isConfirmed =
                  (confirmedAnswers[q.question_id] || "").trim() !== "";

                let cls = "border-[#DCE5DD] bg-white text-[#183D30]";
                if (isActive) {
                  cls = "border-[#103D2E] bg-[#103D2E] text-white";
                } else if (state === "error") {
                  cls = "border-[#B42318] bg-[#B42318]/10 text-[#B42318]";
                } else if (isConfirmed) {
                  cls = "border-[#24734D]/40 bg-[#EAF0EA] text-[#24734D]";
                }

                return (
                  <button
                    key={q.question_id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded border text-sm font-semibold tabular-nums cursor-pointer ${cls}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="space-y-1.5 text-xs text-[#52645A] pt-2 border-t border-[#DCE5DD]">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-[#103D2E] inline-block" />
                Aktif
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-[#EAF0EA] border border-[#24734D]/40 inline-block" />
                Sudah dijawab & tersimpan
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-white border border-[#DCE5DD] inline-block" />
                Belum dijawab
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-[#B42318]/15 border border-[#B42318] inline-block" />
                Gagal disimpan
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="w-full h-11 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium cursor-pointer"
            >
              Kirim Ujian
            </button>
          </div>
        </aside>
      </main>

      {/* Mobile Navigation Drawer */}
      {showNavDrawer && (
        <div className="fixed inset-0 z-50 lg:hidden flex items-end sm:items-center justify-center">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setShowNavDrawer(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white border-t sm:border border-[#DCE5DD] rounded-t-lg sm:rounded-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#183D30]">
                Navigasi Nomor Soal
              </h2>
              <button
                type="button"
                onClick={() => setShowNavDrawer(false)}
                className="p-1 text-[#52645A]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isActive = idx === currentIdx;
                const isConfirmed =
                  (confirmedAnswers[q.question_id] || "").trim() !== "";
                return (
                  <button
                    key={q.question_id}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowNavDrawer(false);
                    }}
                    className={`h-11 rounded border text-sm font-semibold tabular-nums ${
                      isActive
                        ? "border-[#103D2E] bg-[#103D2E] text-white"
                        : isConfirmed
                          ? "border-[#24734D]/40 bg-[#EAF0EA] text-[#24734D]"
                          : "border-[#DCE5DD] bg-white text-[#183D30]"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setShowNavDrawer(false);
                setShowSubmitModal(true);
              }}
              className="w-full h-11 rounded bg-[#103D2E] text-white text-sm font-medium"
            >
              Kirim Ujian
            </button>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="fixed inset-0 bg-black/35"
            onClick={() => !submitting && setShowSubmitModal(false)}
          />
          <div className="relative z-10 max-w-md w-full bg-white border border-[#DCE5DD] rounded-md p-6 space-y-5">
            <h2 className="text-lg font-semibold text-[#183D30]">
              Konfirmasi Pengiriman Ujian
            </h2>
            <div className="grid grid-cols-2 gap-3 text-sm border border-[#DCE5DD] rounded p-4 bg-[#EAF0EA]/30">
              <div>
                <div className="text-xs text-[#52645A]">Sudah Tersimpan</div>
                <div className="text-xl font-semibold text-[#24734D] tabular-nums">
                  {answeredCount} soal
                </div>
              </div>
              <div>
                <div className="text-xs text-[#52645A]">Belum Dijawab</div>
                <div className="text-xl font-semibold text-[#B7791F] tabular-nums">
                  {questions.length - answeredCount} soal
                </div>
              </div>
            </div>
            <p className="text-sm text-[#52645A] leading-relaxed">
              Setelah ujian dikirim, seluruh jawaban akan dikunci dan tidak
              dapat diubah kembali.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowSubmitModal(false)}
                className="h-10 px-4 rounded border border-[#DCE5DD] text-sm text-[#183D30] cursor-pointer"
              >
                Kembali Mengerjakan
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleFinalSubmit(false)}
                className="h-10 px-5 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium cursor-pointer"
              >
                {submitting ? "Mengirim..." : "Konfirmasi Kirim"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
