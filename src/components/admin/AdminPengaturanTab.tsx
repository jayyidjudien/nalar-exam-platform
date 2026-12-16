"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";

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

interface AdminRow {
  user_id: string;
  name: string;
  username: string;
  email?: string;
  status: "active" | "inactive";
}

export function AdminPengaturanTab() {
  const [institutionName, setInstitutionName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [maxAudioPlays, setMaxAudioPlays] = useState(2);
  const [autosaveInterval, setAutosaveInterval] = useState(15);
  const [appsScriptUrl, setAppsScriptUrl] = useState("");
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [syncBusy, setSyncBusy] = useState(false);

  // Admin management form state
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [editingAdminId, setEditingAdminId] = useState<string | null>(null);
  const [admName, setAdmName] = useState("");
  const [admUsername, setAdmUsername] = useState("");
  const [admEmail, setAdmEmail] = useState("");
  const [admPassword, setAdmPassword] = useState("");

  async function loadAll() {
    const [sRes, lRes, aRes] = await Promise.all([
      fetch("/api/admin/settings"),
      fetch("/api/admin/logs"),
      fetch("/api/admin/admins"),
    ]);
    const [sData, lData, aData] = await Promise.all([
      sRes.json(),
      lRes.json(),
      aRes.json(),
    ]);
    if (sData.settings) {
      setInstitutionName(sData.settings.institution_name);
      setSubtitle(sData.settings.platform_subtitle);
      setMaxAudioPlays(sData.settings.default_max_audio_plays);
      setAutosaveInterval(sData.settings.autosave_interval_seconds);
      setAppsScriptUrl(sData.settings.apps_script_url || "");
    }
    setLogs(lData.logs || []);
    setAdmins(aData.admins || []);
  }

  useEffect(() => {
    loadAll();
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

  async function handleSaveAdmin(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");
    const method = editingAdminId ? "PATCH" : "POST";
    const payload = editingAdminId
      ? {
          user_id: editingAdminId,
          name: admName,
          email: admEmail,
          new_password: admPassword || undefined,
        }
      : {
          name: admName,
          username: admUsername,
          email: admEmail,
          password: admPassword,
        };

    const res = await fetch("/api/admin/admins", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menyimpan akun admin.");
      return;
    }
    setMessage(
      editingAdminId
        ? "Akun admin berhasil diperbarui."
        : "Admin baru berhasil ditambahkan."
    );
    setShowAdminForm(false);
    setEditingAdminId(null);
    setAdmName("");
    setAdmUsername("");
    setAdmEmail("");
    setAdmPassword("");
    loadAll();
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
          Kelola akun administrator, aturan platform, integrasi Google Apps
          Script, dan audit log aktivitas.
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

      {/* Manajemen Akun Admin */}
      <section className="border border-[#DCE5DD] rounded-md bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#DCE5DD] bg-[#EAF0EA]/60 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#183D30]">
              Akun Administrator ({admins.length})
            </h2>
            <p className="text-xs text-[#52645A]">
              Ubah email/password admin atau tambahkan akun administrator baru.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingAdminId(null);
              setAdmName("");
              setAdmUsername("");
              setAdmEmail("");
              setAdmPassword("");
              setShowAdminForm((v) => !v);
            }}
            className="h-9 px-3.5 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} />
            Tambah Admin
          </button>
        </div>

        {showAdminForm && (
          <form
            onSubmit={handleSaveAdmin}
            className="p-5 border-b border-[#DCE5DD] bg-[#EAF0EA]/30 space-y-4"
          >
            <h3 className="text-sm font-semibold text-[#183D30]">
              {editingAdminId ? "Ubah Akun Admin" : "Tambah Admin Baru"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#183D30] mb-1">
                  Nama
                </label>
                <input
                  type="text"
                  required
                  value={admName}
                  onChange={(e) => setAdmName(e.target.value)}
                  className="w-full h-9 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#183D30] mb-1">
                  Email Login
                </label>
                <input
                  type="email"
                  required
                  value={admEmail}
                  onChange={(e) => setAdmEmail(e.target.value)}
                  className="w-full h-9 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
                />
              </div>
              {!editingAdminId && (
                <div>
                  <label className="block text-xs font-medium text-[#183D30] mb-1">
                    Username (Opsional)
                  </label>
                  <input
                    type="text"
                    value={admUsername}
                    onChange={(e) => setAdmUsername(e.target.value)}
                    placeholder="Otomatis dari email"
                    className="w-full h-9 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-[#183D30] mb-1">
                  {editingAdminId
                    ? "Password Baru (Opsional)"
                    : "Password (Min. 6 karakter)"}
                </label>
                <input
                  type="password"
                  required={!editingAdminId}
                  value={admPassword}
                  onChange={(e) => setAdmPassword(e.target.value)}
                  placeholder={editingAdminId ? "Kosongkan jika tetap" : ""}
                  className="w-full h-9 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdminForm(false)}
                className="h-8 px-3 rounded border border-[#DCE5DD] bg-white text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-8 px-4 rounded bg-[#103D2E] text-white text-xs font-medium cursor-pointer"
              >
                Simpan Admin
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#EAF0EA]/30 border-b border-[#DCE5DD] text-xs text-[#52645A]">
              <tr>
                <th className="px-4 py-2.5">Nama</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Username</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE5DD]">
              {admins.map((a) => (
                <tr key={a.user_id}>
                  <td className="px-4 py-3 font-medium text-[#183D30]">
                    {a.name}
                  </td>
                  <td className="px-4 py-3 text-[#52645A]">{a.email || "-"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[#52645A]">
                    {a.username}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-2 py-0.5 rounded bg-[#EAF0EA] text-[#24734D] font-medium">
                      {a.status === "active" ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAdminId(a.user_id);
                        setAdmName(a.name);
                        setAdmUsername(a.username);
                        setAdmEmail(a.email || "");
                        setAdmPassword("");
                        setShowAdminForm(true);
                      }}
                      className="text-xs text-[#103D2E] font-medium hover:underline cursor-pointer"
                    >
                      Ubah Email / Password
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Konfigurasi Umum & Google Apps Script */}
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
