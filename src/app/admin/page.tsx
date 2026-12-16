"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  Volume2,
  CheckSquare,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import {
  AdminOverviewTab,
  type OverviewData,
} from "@/components/admin/AdminOverviewTab";
import { AdminPesertaTab } from "@/components/admin/AdminPesertaTab";
import { AdminBankSoalTab } from "@/components/admin/AdminBankSoalTab";
import { AdminUjianTab } from "@/components/admin/AdminUjianTab";
import { AdminAudioTab } from "@/components/admin/AdminAudioTab";
import { AdminKoreksiTab } from "@/components/admin/AdminKoreksiTab";
import { AdminHasilTab } from "@/components/admin/AdminHasilTab";
import { AdminPengaturanTab } from "@/components/admin/AdminPengaturanTab";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "peserta", label: "Manajemen Peserta", icon: Users },
  { id: "soal", label: "Bank Soal", icon: BookOpen },
  { id: "ujian", label: "Manajemen Ujian", icon: ClipboardList },
  { id: "audio", label: "Audio & Media", icon: Volume2 },
  { id: "koreksi", label: "Koreksi Jawaban", icon: CheckSquare },
  { id: "hasil", label: "Hasil Ujian", icon: BarChart3 },
  { id: "pengaturan", label: "Pengaturan", icon: Settings },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [user, setUser] = useState<{ name: string; username: string } | null>(
    null
  );
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  async function loadOverview() {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      setOverview(await res.json());
    }
  }

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (res) => {
        if (!res.ok) {
          router.replace("/admin/login");
          return;
        }
        const data = await res.json();
        if (data.user?.role !== "admin") {
          router.replace("/peserta");
          return;
        }
        setUser(data.user);
        setCheckingAuth(false);
        loadOverview();
      })
      .catch(() => router.replace("/admin/login"));
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-sm text-[#52645A]">
        Memverifikasi sesi Admin...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-[#DCE5DD] bg-white shrink-0">
        <div className="h-16 px-5 border-b border-[#DCE5DD] flex items-center gap-3">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#103D2E] text-white font-semibold text-sm">
            N
          </span>
          <div>
            <div className="font-semibold text-sm text-[#183D30] leading-tight">
              Sistem Ujian Online
            </div>
            <div className="text-[11px] text-[#52645A]">Panel Admin</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#103D2E] text-white"
                    : "text-[#52645A] hover:bg-[#EAF0EA] hover:text-[#183D30]"
                }`}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#DCE5DD] space-y-3">
          <div className="text-xs">
            <div className="font-semibold text-[#183D30]">{user?.name}</div>
            <div className="text-[#52645A]">{user?.username}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full h-9 px-3 rounded border border-[#DCE5DD] hover:border-[#B42318] hover:text-[#B42318] text-xs font-medium text-[#52645A] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut size={14} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white border-r border-[#DCE5DD] flex flex-col h-full z-10">
            <div className="h-16 px-4 border-b border-[#DCE5DD] flex items-center justify-between">
              <span className="font-semibold text-[#183D30]">NALAR Admin</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 text-[#52645A]"
              >
                <X size={18} />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium ${
                      active
                        ? "bg-[#103D2E] text-white"
                        : "text-[#52645A] hover:bg-[#EAF0EA]"
                    }`}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#DCE5DD]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full h-9 rounded border border-[#DCE5DD] text-xs font-medium text-[#52645A]"
              >
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden h-14 px-4 border-b border-[#DCE5DD] flex items-center justify-between bg-white">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="p-2 -ml-2 text-[#183D30]"
            aria-label="Buka menu"
          >
            <Menu size={20} />
          </button>
          <span className="font-semibold text-sm text-[#183D30]">
            NALAR Admin
          </span>
          <div className="w-6" />
        </header>

        <main className="flex-1 p-6 sm:p-8 max-w-6xl w-full mx-auto">
          {activeTab === "overview" && (
            <AdminOverviewTab
              data={overview}
              onNavigate={setActiveTab}
              onRefresh={loadOverview}
            />
          )}
          {activeTab === "peserta" && <AdminPesertaTab />}
          {activeTab === "soal" && <AdminBankSoalTab />}
          {activeTab === "ujian" && <AdminUjianTab />}
          {activeTab === "audio" && <AdminAudioTab />}
          {activeTab === "koreksi" && <AdminKoreksiTab />}
          {activeTab === "hasil" && <AdminHasilTab />}
          {activeTab === "pengaturan" && <AdminPengaturanTab />}
        </main>
      </div>
    </div>
  );
}
