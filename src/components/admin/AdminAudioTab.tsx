"use client";

import React, { useEffect, useState } from "react";
import { Upload, Trash2, Volume2 } from "lucide-react";

interface AudioItem {
  audio_id: string;
  drive_file_id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  uploaded_at: string;
  used_by_questions: number;
}

export function AdminAudioTab() {
  const [media, setMedia] = useState<AudioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [externalName, setExternalName] = useState("");

  async function fetchMedia() {
    setLoading(true);
    const res = await fetch("/api/admin/audio");
    const data = await res.json();
    setMedia(data.media || []);
    setLoading(false);
  }

  useEffect(() => {
    fetchMedia();
  }, []);

  async function handleUploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError("Ukuran file lokal maksimal 3 MB. Untuk file besar, gunakan tautan Google Drive.");
      return;
    }
    setError("");
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      const res = await fetch("/api/admin/audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file_name: file.name,
          mime_type: file.type || "audio/mpeg",
          data_base64: base64,
        }),
      });
      setUploading(false);
      if (res.ok) {
        setMessage(`Berkas audio '${file.name}' berhasil diunggah.`);
        fetchMedia();
      } else {
        setError("Gagal mengunggah audio.");
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleAddExternal(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admin/audio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        file_name: externalName,
        external_url: externalUrl,
        mime_type: "audio/mpeg",
      }),
    });
    if (res.ok) {
      setMessage("Referensi audio eksternal / Drive berhasil ditambahkan.");
      setExternalName("");
      setExternalUrl("");
      fetchMedia();
    } else {
      setError("Gagal menambahkan referensi audio.");
    }
  }

  async function handleDelete(audioId: string) {
    await fetch(`/api/admin/audio?audio_id=${encodeURIComponent(audioId)}`, {
      method: "DELETE",
    });
    setMessage("Media audio dihapus.");
    fetchMedia();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE5DD] pb-5">
        <div>
          <h1 className="text-[28px] font-semibold text-[#183D30] tracking-tight">
            Audio & Media
          </h1>
          <p className="text-sm text-[#52645A] mt-1">
            Unggah berkas audio atau daftarkan ID/URL Google Drive untuk soal
            menyimak. URL sumber tidak pernah diekspos ke peserta.
          </p>
        </div>
        <label className="h-9 px-4 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer">
          <Upload size={14} />
          {uploading ? "Mengunggah..." : "Unggah Berkas Audio"}
          <input
            type="file"
            accept="audio/*"
            onChange={handleUploadFile}
            className="hidden"
          />
        </label>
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

      {/* External / Drive URL form */}
      <form
        onSubmit={handleAddExternal}
        className="border border-[#DCE5DD] rounded-md p-5 bg-[#EAF0EA]/30 grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-[#183D30] mb-1">
            Nama Berkas Audio
          </label>
          <input
            type="text"
            required
            placeholder="listening-bagian-2.mp3"
            value={externalName}
            onChange={(e) => setExternalName(e.target.value)}
            className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#183D30] mb-1">
            URL Streaming / Google Drive Direct Link
          </label>
          <input
            type="url"
            required
            placeholder="https://..."
            value={externalUrl}
            onChange={(e) => setExternalUrl(e.target.value)}
            className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
          />
        </div>
        <button
          type="submit"
          className="h-10 px-4 rounded border border-[#103D2E] text-[#103D2E] hover:bg-[#EAF0EA] text-sm font-medium cursor-pointer"
        >
          Simpan Referensi Audio
        </button>
      </form>

      {/* Media List */}
      <div className="border border-[#DCE5DD] rounded-md overflow-x-auto bg-white">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#EAF0EA]/60 border-b border-[#DCE5DD] text-xs uppercase tracking-wider text-[#52645A]">
            <tr>
              <th className="px-4 py-3">ID Audio</th>
              <th className="px-4 py-3">Nama Berkas</th>
              <th className="px-4 py-3">Drive File ID</th>
              <th className="px-4 py-3">Pratinjau</th>
              <th className="px-4 py-3">Dipakai</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE5DD]">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#52645A]">
                  Memuat daftar audio...
                </td>
              </tr>
            ) : media.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#52645A]">
                  Belum ada media audio.
                </td>
              </tr>
            ) : (
              media.map((m) => (
                <tr key={m.audio_id}>
                  <td className="px-4 py-3 font-mono text-xs text-[#52645A]">
                    {m.audio_id}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#183D30]">
                    <div className="flex items-center gap-2">
                      <Volume2 size={15} className="text-[#103D2E]" />
                      {m.file_name}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#52645A]">
                    {m.drive_file_id}
                  </td>
                  <td className="px-4 py-3">
                    <audio
                      controls
                      preload="none"
                      src={`/api/media/audio/${m.audio_id}`}
                      className="h-8 max-w-[220px]"
                    />
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#52645A]">
                    {m.used_by_questions} soal
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(m.audio_id)}
                      className="text-xs text-[#B42318] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 size={13} />
                      Hapus
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
