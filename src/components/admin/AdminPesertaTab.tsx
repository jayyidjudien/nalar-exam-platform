"use client";

import React, { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import { Plus, Upload, Search, Download } from "lucide-react";

interface PesertaRow {
  user_id: string;
  name: string;
  username: string;
  email?: string;
  status: "active" | "inactive";
  created_at: string;
  attempt_count: number;
}

export function AdminPesertaTab() {
  const [users, setUsers] = useState<PesertaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Add/Edit form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Import state
  const [importRows, setImportRows] = useState<
    Array<{ name: string; username: string; email: string; password: string }>
  >([]);
  const [showImportPreview, setShowImportPreview] = useState(false);

  async function fetchUsers() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      setUsers(data.users || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  async function handleSaveUser(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    const method = editingId ? "PATCH" : "POST";
    const payload = editingId
      ? { user_id: editingId, name, email, new_password: password || undefined }
      : { name, username, email, password };

    const res = await fetch("/api/admin/users", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menyimpan data peserta.");
      return;
    }
    setMessage(editingId ? "Data peserta diperbarui." : "Peserta baru ditambahkan.");
    setShowForm(false);
    setEditingId(null);
    setName("");
    setUsername("");
    setEmail("");
    setPassword("");
    fetchUsers();
  }

  async function toggleStatus(u: PesertaRow) {
    const nextStatus = u.status === "active" ? "inactive" : "active";
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: u.user_id, status: nextStatus }),
    });
    setMessage(
      `Akun ${u.name} ${nextStatus === "active" ? "diaktifkan" : "dinonaktifkan"}.`
    );
    fetchUsers();
  }

  function handleDownloadTemplate() {
    const ws = XLSX.utils.json_to_sheet([
      {
        name: "Dewi Lestari",
        username: "peserta4",
        email: "dewi@nalar.ac.id",
        password: "Password123",
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Peserta");
    XLSX.writeFile(wb, "template-impor-peserta-nalar.xlsx");
  }

  function handleExcelFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
      const mapped = json.map((r) => ({
        name: String(r.name || r.Nama || "").trim(),
        username: String(r.username || r.Username || "").trim(),
        email: String(r.email || r.Email || "").trim(),
        password: String(r.password || r.Password || "peserta123").trim(),
      }));
      setImportRows(mapped);
      setShowImportPreview(true);
    };
    reader.readAsArrayBuffer(file);
  }

  async function confirmImport() {
    setError("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bulk: importRows }),
    });
    const data = await res.json();
    setShowImportPreview(false);
    setImportRows([]);
    setMessage(
      `Impor selesai: ${data.created} peserta ditambahkan, ${data.errors?.length || 0} baris gagal.`
    );
    fetchUsers();
  }

  const filtered = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      (u.email || "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ? true : u.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE5DD] pb-5">
        <div>
          <h1 className="text-[28px] font-semibold text-[#183D30] tracking-tight">
            Manajemen Peserta
          </h1>
          <p className="text-sm text-[#52645A] mt-1">
            Kelola akun peserta, status aktif, reset password, dan impor Excel.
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
            Impor Excel
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleExcelFile}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setName("");
              setUsername("");
              setEmail("");
              setPassword("");
              setShowForm(true);
            }}
            className="h-9 px-4 rounded bg-[#103D2E] hover:bg-[#183D30] text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={15} />
            Tambah Peserta
          </button>
        </div>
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

      {/* Import Preview Modal/Panel */}
      {showImportPreview && (
        <div className="border border-[#103D2E] rounded-md p-5 bg-[#EAF0EA]/30 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#183D30]">
              Pratinjau Impor Peserta ({importRows.length} baris)
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowImportPreview(false)}
                className="h-8 px-3 rounded border border-[#DCE5DD] bg-white text-xs text-[#52645A] cursor-pointer"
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
                  <th className="px-3 py-2">Nama</th>
                  <th className="px-3 py-2">Username</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Validasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5DD]">
                {importRows.map((r, idx) => {
                  const valid = Boolean(r.name && r.username);
                  return (
                    <tr key={idx}>
                      <td className="px-3 py-2">{r.name || "-"}</td>
                      <td className="px-3 py-2">{r.username || "-"}</td>
                      <td className="px-3 py-2">{r.email || "-"}</td>
                      <td className="px-3 py-2">
                        {valid ? (
                          <span className="text-[#24734D]">Siap impor</span>
                        ) : (
                          <span className="text-[#B42318]">
                            Nama & username wajib
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSaveUser}
          className="border border-[#DCE5DD] rounded-md p-5 bg-[#EAF0EA]/30 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#183D30]">
            {editingId ? "Edit Data Peserta" : "Tambah Peserta Baru"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                Username
              </label>
              <input
                type="text"
                required={!editingId}
                disabled={Boolean(editingId)}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm disabled:bg-[#EAF0EA]/50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                Email (Opsional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#183D30] mb-1">
                {editingId ? "Password Baru (Opsional)" : "Password"}
              </label>
              <input
                type="password"
                required={!editingId}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={editingId ? "Kosongkan jika tetap" : "Min. 4 karakter"}
                className="w-full h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-9 px-4 rounded border border-[#DCE5DD] bg-white text-sm text-[#52645A] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded bg-[#103D2E] text-white text-sm font-medium cursor-pointer"
            >
              Simpan Peserta
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68756C]"
          />
          <input
            type="text"
            placeholder="Cari nama, username, atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-3 rounded border border-[#DCE5DD] text-sm"
          />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[#52645A]">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "active" | "inactive")
            }
            className="h-10 px-3 rounded border border-[#DCE5DD] bg-white text-sm"
          >
            <option value="all">Semua</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="border border-[#DCE5DD] rounded-md overflow-x-auto bg-white">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#EAF0EA]/60 border-b border-[#DCE5DD] text-xs uppercase tracking-wider text-[#52645A]">
            <tr>
              <th className="px-4 py-3">ID Peserta</th>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Username / Email</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Percobaan</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE5DD]">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#52645A]">
                  Memuat daftar peserta...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#52645A]">
                  Tidak ada peserta yang sesuai kriteria.
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u.user_id} className="hover:bg-[#EAF0EA]/25">
                  <td className="px-4 py-3 font-mono text-xs text-[#52645A]">
                    {u.user_id}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#183D30]">
                    {u.name}
                  </td>
                  <td className="px-4 py-3 text-[#52645A]">
                    <div>{u.username}</div>
                    {u.email && <div className="text-xs">{u.email}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded ${
                        u.status === "active"
                          ? "bg-[#EAF0EA] text-[#24734D]"
                          : "bg-[#68756C]/15 text-[#68756C]"
                      }`}
                    >
                      {u.status === "active" ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#52645A]">
                    {u.attempt_count} ujian
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(u.user_id);
                        setName(u.name);
                        setUsername(u.username);
                        setEmail(u.email || "");
                        setPassword("");
                        setShowForm(true);
                      }}
                      className="text-xs text-[#103D2E] font-medium hover:underline cursor-pointer"
                    >
                      Edit / Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStatus(u)}
                      className="text-xs text-[#52645A] hover:text-[#B42318] font-medium cursor-pointer"
                    >
                      {u.status === "active" ? "Nonaktifkan" : "Aktifkan"}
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
