"use client";

import React, { useEffect, useState } from "react";

interface LogRow {
  log_id: string;
  actor_name: string;
  actor_role: string;
  action: string;
  object_type: string;
  object_id: string;
  detail: string;
  server_timestamp: string;
}

export function AdminPengaturanTab() {
  const [institutionName, setInstitutionName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [maxAudioPlays, setMaxAudioPlays] = useState(2);
  const [autosaveInterval, setAutosaveInterval] = useState(15);
  const [appsScriptUrl, setAppsScriptUrl] = useState("");
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [syncBusy, setSyncBusy] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/settings").then((r) => r.json()),
      fetch("/api/admin/logs").then((r) => r.json()),
    ]).then(([sData, lData]) => {
      if (sData.settings) {
        setInstitutionName(sData.settings.institution_name);
        setSubtitle(sData.settings.platform_subtitle);
        setMaxAudioPlays(sData.settings.default_max_audio_plays);
        setAutosaveInterval(sData.settings.autosave_interval_seconds);
        setAppsScriptUrl(sData.settings.apps_script_url || "");
      }
      setLogs(lData.logs || []);
    });
  }, []);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        institution_name: institutionName,
        platform_subtitle: subtitle,
        default_max_audio_plays: maxAudioPlays,
        autosave_interval_seconds: autosaveInterval,
        apps_script_url: appsScriptUrl,
      }),
    });
    if (res.ok) {
      setMessage("Pengaturan platform berhasil disimpan.");
    } else {
      setError("Gagal menyimpan pengaturan.");
    }
  }

  async function handleAppsScriptAction(mode: "ping" | "push" | "pull") {
    setMessage("");
    setError("");
    setSyncBusy(true);
    try {
      const res = await fetch("/api/admin/settings/apps-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, url: appsScriptUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal terhubung ke Google Apps Script.");
      } else if (mode === "ping") {
        setMessage(
          `Koneksi berhasil ke Spreadsheet: "${data.spreadsheet_name}". Tab siap.`
        );
      } else if (mode === "push") {
        setMessage("Seluruh data berhasil dikirim ke Google Sheets.");
      } else {
        setMessage(data.message || "Data berhasil dimuat dari Google Sheets.");
      }
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setSyncBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DCE5DD] pb-5">
        <h1 className="text-[28px] font-semibold text-[#183D30] tracking-tight">
          Pengaturan & Log Aktivitas
        </h1>
        <p className="text-sm text-[#52645A] mt-1">
          Konfigurasi aturan dasar platform, integrasi Google Apps Script, dan
          audit log aktivitas server.
        </p>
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

      <form
        onSubmit={saveSettings}
        className="border border-[#DCE5DD] rounded-md p-6 bg-white space-y-4 max-w-3xl"
      >
        <h2 className="text-base font-semibold text-[#183D30]">
          Konfigurasi Umum & Google Apps Script
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#183D30] mb-1">
              Nama Institusi / Platform
            </label>
            <input
              type="text"
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              className="w-full h-10 px-3 rounded border border-[#DCE5DD] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#183D30] mb-1">
              Subjudul Platform
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full h-10 px-3 rounded border border-[#DCE5DD] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#183D30] mb-1">
              Batas Pemutaran Audio (Kali)
            </label>
            <input
              type="number"
              min={1}
              max={5}
              value={maxAudioPlays}
              onChange={(e) => setMaxAudioPlays(Number(e.target.value))}
              className="w-full h-10 px-3 rounded border border-[#DCE5DD] text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#183D30] mb-1">
              Interval Autosave (Detik)
            </label>
            <input
              type="number"
              min={5}
              max={60}
              value={autosaveInterval}
              onChange={(e) => setAutosaveInterval(Number(e.target.value))}
              className="w-full h-10 px-3 rounded border border-[#DCE5DD] text-sm tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#183D30] mb-1">
              Google Apps Script Web App URL
            </label>
            <input
              type="url"
              placeholder="https://script.google.com/macros/s/.../exec"
              value={appsScriptUrl}
              onChange={(e) => setAppsScriptUrl(e.target.value)}
              className="w-full h-10 px-3 rounded border border-[#DCE5DD] text-sm font-mono"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="submit"
            className="h-10 px-5 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium cursor-pointer"
          >
            Simpan Pengaturan
          </button>
          <button
            type="button"
            disabled={syncBusy || !appsScriptUrl}
            onClick={() => handleAppsScriptAction("ping")}
            className="h-10 px-4 rounded border border-[#103D2E] text-[#103D2E] hover:bg-[#EAF0EA] disabled:opacity-50 text-sm font-medium cursor-pointer"
          >
            Uji Koneksi Sheets
          </button>
          <button
            type="button"
            disabled={syncBusy || !appsScriptUrl}
            onClick={() => handleAppsScriptAction("push")}
            className="h-10 px-4 rounded border border-[#DCE5DD] text-[#183D30] hover:bg-[#EAF0EA] disabled:opacity-50 text-sm cursor-pointer"
          >
            Kirim Data ke Sheets
          </button>
          <button
            type="button"
            disabled={syncBusy || !appsScriptUrl}
            onClick={() => handleAppsScriptAction("pull")}
            className="h-10 px-4 rounded border border-[#DCE5DD] text-[#183D30] hover:bg-[#EAF0EA] disabled:opacity-50 text-sm cursor-pointer"
          >
            Muat dari Sheets
          </button>
        </div>
      </form>

      {/* Audit Logs */}
      <section className="border border-[#DCE5DD] rounded-md bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#DCE5DD] bg-[#EAF0EA]/60">
          <h2 className="text-sm font-semibold text-[#183D30]">
            Log Aktivitas Server ({logs.length})
          </h2>
        </div>
        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#EAF0EA]/30 border-b border-[#DCE5DD] text-[#52645A]">
              <tr>
                <th className="px-4 py-2.5">Waktu Server</th>
                <th className="px-4 py-2.5">Aktor</th>
                <th className="px-4 py-2.5">Aksi</th>
                <th className="px-4 py-2.5">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE5DD]">
              {logs.map((l) => (
                <tr key={l.log_id}>
                  <td className="px-4 py-2.5 tabular-nums text-[#52645A] whitespace-nowrap">
                    {new Date(l.server_timestamp).toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-[#183D30]">
                    {l.actor_name}{" "}
                    <span className="text-[#68756C]">({l.actor_role})</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[#103D2E]">
                    {l.action}
                  </td>
                  <td className="px-4 py-2.5 text-[#52645A]">{l.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
