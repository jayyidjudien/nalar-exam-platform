"use client";

import React, { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { Plus, Upload, Download, Trash2 } from "lucide-react";

interface ExamOpt {
  exam_id: string;
  title: string;
}

interface AudioOpt {
  audio_id: string;
  file_name: string;
}

interface QuestionRow {
  question_id: string;
  exam_id: string;
  type: "pg" | "pg_audio" | "pg_image" | "essay";
  question_text: string;
  media_id: string | null;
  image_url: string | null;
  correct_option_id: string | null;
  weight: number;
  order: number;
  active: boolean;
  options: Array<{
    option_id: string;
    option_text: string;
    option_order: number;
  }>;
  audio: AudioOpt | null;
}

export function AdminBankSoalTab() {
  const [exams, setExams] = useState<ExamOpt[]>([]);
  const [audios, setAudios] = useState<AudioOpt[]>([]);
  const [selectedExam, setSelectedExam] = useState("");
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [qType, setQType] = useState<QuestionRow["type"]>("pg");
  const [qText, setQText] = useState("");
  const [weight, setWeight] = useState(20);
  const [mediaId, setMediaId] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [opts, setOpts] = useState(["", "", "", ""]);
  const [correctIdx, setCorrectIdx] = useState(0);

  // Excel import preview
  const [importRows, setImportRows] = useState<Array<Record<string, unknown>>>(
    []
  );
  const [showImport, setShowImport] = useState(false);

  async function loadInitial() {
    setLoading(true);
    const [eRes, aRes] = await Promise.all([
      fetch("/api/admin/exams"),
      fetch("/api/admin/audio"),
    ]);
    const eData = await eRes.json();
    const aData = await aRes.json();
    const examList: ExamOpt[] = eData.exams || [];
    setExams(examList);
    setAudios(aData.media || []);
    const initialExam = selectedExam || examList[0]?.exam_id || "";
    setSelectedExam(initialExam);
    if (initialExam) {
      await fetchQuestions(initialExam);
    } else {
      setLoading(false);
    }
  }

  async function fetchQuestions(examId: string) {
    setLoading(true);
    const res = await fetch(
      `/api/admin/questions?exam_id=${encodeURIComponent(examId)}`
    );
    const data = await res.json();
    setQuestions(data.questions || []);
    setLoading(false);
  }

  useEffect(() => {
    loadInitial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreateQuestion(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        exam_id: selectedExam,
        type: qType,
        question_text: qText,
        weight,
        media_id: qType === "pg_audio" ? mediaId || null : null,
        image_url: qType === "pg_image" ? imageUrl || null : null,
        options:
          qType === "essay"
            ? []
            : opts.map((text, idx) => ({
                option_text: text,
                is_correct: idx === correctIdx,
              })),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menyimpan soal.");
      return;
    }
    setMessage("Soal baru berhasil ditambahkan.");
    setShowForm(false);
    setQText("");
    setOpts(["", "", "", ""]);
    fetchQuestions(selectedExam);
  }

  async function handleDelete(qId: string) {
    await fetch(`/api/admin/questions?question_id=${encodeURIComponent(qId)}`, {
      method: "DELETE",
    });
    setMessage("Soal dihapus atau dinonaktifkan.");
    fetchQuestions(selectedExam);
  }

  function handleDownloadTemplate() {
    const ws = XLSX.utils.json_to_sheet([
      {
        type: "pg",
        question_text: "Ibukota negara Indonesia saat ini adalah...",
        option_a: "Jakarta",
        option_b: "Bandung",
        option_c: "Surabaya",
        option_d: "Medan",
        correct_key: "A",
        weight: 20,
      },
      {
        type: "essay",
        question_text: "Jelaskan peran validasi server dalam ujian online.",
        option_a: "",
        option_b: "",
        option_c: "",
        option_d: "",
        correct_key: "",
        weight: 30,
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Soal");
    XLSX.writeFile(wb, "template-impor-soal-nalar.xlsx");
  }

  function handleExcelUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
      setImportRows(rows);
      setShowImport(true);
    };
    reader.readAsArrayBuffer(file);
  }

  async function confirmImport() {
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exam_id: selectedExam, bulk: importRows }),
    });
    const data = await res.json();
    setShowImport(false);
    setImportRows([]);
    setMessage(
      `Impor selesai: ${data.imported} soal berhasil, ${data.errors?.length || 0} baris gagal.`
    );
    fetchQuestions(selectedExam);
  }

  const typeLabel: Record<QuestionRow["type"], string> = {
    pg: "Pilihan Ganda",
    pg_audio: "PG + Audio",
    pg_image: "PG + Gambar",
    essay: "Esai (Manual)",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE5DD] pb-5">
        <div>
          <h1 className="text-[28px] font-semibold text-[#183D30] tracking-tight">
            Bank Soal
          </h1>
          <p className="text-sm text-[#52645A] mt-1">
            Kelola butir soal manual, soal audio, gambar, dan impor Excel.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="h-9 px-3.5 rounded border border-[#DCE5DD] bg-white hover:bg-[#EAF0EA] text-sm text-[#183D30] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} />
            Template Excel
          </button>
          <label className="h-9 px-3.5 rounded border border-[#103D2E] text-[#103D2E] hover:bg-[#EAF0EA] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer">
            <Upload size={14} />
            Impor Soal
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleExcelUpload}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="h-9 px-4 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={15} />
            Tambah Soal
          </button>
        </div>
      </div>

      {/* Exam selector */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-[#183D30]">
          Pilih Ujian:
        </label>
        <select
          value={selectedExam}
          onChange={(e) => {
            setSelectedExam(e.target.value);
            fetchQuestions(e.target.value);
          }}
          className="h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm min-w-[280px]"
        >
          {exams.map((ex) => (
            <option key={ex.exam_id} value={ex.exam_id}>
              {ex.title}
            </option>
          ))}
        </select>
        <span className="text-xs text-[#52645A] tabular-nums">
          Total: {questions.length} soal
        </span>
      </div>

      {message && (
        <div className="border border-[#24734D]/30 bg-[#EAF0EA] text-[#24734D] text-sm px-4 py-3 rounded">
          {message}
        </div>
      )}
      {error && (
        <div className="border border-[#B42318]/30 bg-[#B42318]/5 text-[#B42318] text-sm px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Excel Preview */}
      {showImport && (
        <div className="border border-[#103D2E] rounded-md p-5 bg-[#EAF0EA]/30 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#183D30]">
              Pratinjau Impor Soal ({importRows.length} baris)
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="h-8 px-3 rounded border border-[#DCE5DD] bg-white text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmImport}
                className="h-8 px-4 rounded bg-[#103D2E] text-white text-xs font-medium cursor-pointer"
              >
                Konfirmasi Impor
              </button>
            </div>
          </div>
          <div className="overflow-x-auto border border-[#DCE5DD] rounded bg-white">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#EAF0EA]/60 border-b border-[#DCE5DD]">
                <tr>
                  <th className="px-3 py-2">Tipe</th>
                  <th className="px-3 py-2">Pertanyaan</th>
                  <th className="px-3 py-2">Kunci</th>
                  <th className="px-3 py-2">Bobot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5DD]">
                {importRows.map((r, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2">{String(r.type || "pg")}</td>
                    <td className="px-3 py-2">
                      {String(r.question_text || "-")}
                    </td>
                    <td className="px-3 py-2">{String(r.correct_key || "-")}</td>
                    <td className="px-3 py-2">{String(r.weight || 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manual Question Form */}
      {showForm && (
        <form
          onSubmit={handleCreateQuestion}
          className="border border-[#DCE5DD] rounded-md p-5 bg-[#EAF0EA]/30 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#183D30]">
            Tambah Soal Baru
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                Jenis Soal
              </label>
              <select
                value={qType}
                onChange={(e) =>
                  setQType(e.target.value as QuestionRow["type"])
                }
                className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
              >
                <option value="pg">Pilihan Ganda</option>
                <option value="pg_audio">Pilihan Ganda + Audio</option>
                <option value="pg_image">Pilihan Ganda + Gambar</option>
                <option value="essay">Esai (Koreksi Manual)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                Bobot Nilai
              </label>
              <input
                type="number"
                min={1}
                required
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm tabular-nums"
              />
            </div>
            {qType === "pg_audio" && (
              <div>
                <label className="block text-xs font-medium text-[#183D30] mb-1">
                  Pilih Media Audio
                </label>
                <select
                  value={mediaId}
                  onChange={(e) => setMediaId(e.target.value)}
                  className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
                >
                  <option value="">-- Pilih Audio --</option>
                  {audios.map((a) => (
                    <option key={a.audio_id} value={a.audio_id}>
                      {a.file_name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {qType === "pg_image" && (
              <div>
                <label className="block text-xs font-medium text-[#183D30] mb-1">
                  URL Gambar
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#183D30] mb-1">
              Teks Pertanyaan
            </label>
            <textarea
              rows={3}
              required
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              className="w-full p-3 rounded border border-[#DCE5DD] bg-white text-sm"
            />
          </div>

          {qType !== "essay" && (
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-[#183D30]">
                Pilihan Jawaban (pilih radio untuk kunci jawaban benar)
              </div>
              {opts.map((val, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="correct_key"
                    checked={correctIdx === idx}
                    onChange={() => setCorrectIdx(idx)}
                    className="h-4 w-4 accent-[#103D2E]"
                  />
                  <span className="text-xs font-semibold w-5 text-[#52645A]">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <input
                    type="text"
                    required={idx < 2}
                    placeholder={`Opsi ${String.fromCharCode(65 + idx)}`}
                    value={val}
                    onChange={(e) => {
                      const next = [...opts];
                      next[idx] = e.target.value;
                      setOpts(next);
                    }}
                    className="flex-1 h-9 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-9 px-4 rounded border border-[#DCE5DD] bg-white text-sm cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded bg-[#103D2E] text-white text-sm font-medium cursor-pointer"
            >
              Simpan Soal
            </button>
          </div>
        </form>
      )}

      {/* Question List */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-8 text-sm text-[#52645A]">Memuat soal...</div>
        ) : questions.length === 0 ? (
          <div className="border border-[#DCE5DD] rounded-md p-8 text-center text-sm text-[#52645A]">
            Belum ada soal pada ujian ini.
          </div>
        ) : (
          questions.map((q, index) => (
            <div
              key={q.question_id}
              className="border border-[#DCE5DD] rounded-md p-5 bg-white space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#103D2E] text-white tabular-nums">
                    No. {index + 1}
                  </span>
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-[#EAF0EA] text-[#183D30]">
                    {typeLabel[q.type]}
                  </span>
                  <span className="text-xs text-[#52645A] tabular-nums">
                    Bobot: {q.weight}
                  </span>
                  {q.audio && (
                    <span className="text-xs text-[#103D2E] underline">
                      Audio: {q.audio.file_name}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(q.question_id)}
                  className="text-xs text-[#B42318] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={13} />
                  Hapus
                </button>
              </div>
              <p className="text-sm text-[#183D30] leading-relaxed">
                {q.question_text}
              </p>
              {q.options.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {q.options.map((opt, oIdx) => {
                    const isKey = opt.option_id === q.correct_option_id;
                    return (
                      <div
                        key={opt.option_id}
                        className={`text-xs px-3 py-2 rounded border ${
                          isKey
                            ? "border-[#24734D] bg-[#EAF0EA] text-[#183D30] font-medium"
                            : "border-[#DCE5DD] text-[#52645A]"
                        }`}
                      >
                        <span className="font-semibold mr-1.5">
                          {String.fromCharCode(65 + oIdx)}.
                        </span>
                        {opt.option_text}
                        {isKey && " (Kunci)"}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
