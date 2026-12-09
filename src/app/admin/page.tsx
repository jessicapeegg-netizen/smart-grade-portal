"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Link2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import type { SheetSource } from "@/lib/types";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sheets, setSheets] = useState<SheetSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [newUrl, setNewUrl] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function loadSheets() {
    setLoading(true);
    try {
      const res = await fetch("/api/sheets");
      const data = await res.json();
      setSheets(data.sheets || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const saved = sessionStorage.getItem("admin_pw");
    if (saved) {
      setPassword(saved);
      setAuthed(true);
    }
    loadSheets();
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!password.trim()) return;
    setAuthError(null);
    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "x-admin-password": password },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setAuthError(data.error || "รหัสผ่านผู้ดูแลระบบไม่ถูกต้อง");
        return;
      }
      sessionStorage.setItem("admin_pw", password);
      setAuthed(true);
      setToast(null);
    } catch {
      setAuthError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  }

  function handleLogout() {
    sessionStorage.removeItem("admin_pw");
    setPassword("");
    setAuthed(false);
    setToast(null);
  }

  async function handleAddSheet(e: React.FormEvent) {
    e.preventDefault();
    if (!newUrl.trim()) return;
    setSubmitting(true);
    setToast(null);
    try {
      const res = await fetch("/api/sheets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify({ url: newUrl, title: newTitle }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setAuthed(false);
          sessionStorage.removeItem("admin_pw");
        }
        setToast({ type: "err", text: data.error || "เพิ่มชีทไม่สำเร็จ" });
        return;
      }
      setNewUrl("");
      setNewTitle("");
      setToast({
        type: "ok",
        text: `เชื่อมต่อสำเร็จ: ${data.sheet.subject} (พบนักเรียน ${data.stats?.studentCount ?? 0} คน)`,
      });
      await loadSheets();
    } catch {
      setToast({ type: "err", text: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(sheet: SheetSource) {
    setBusyId(sheet.id);
    setToast(null);
    try {
      const res = await fetch(`/api/sheets/${sheet.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify({ enabled: !sheet.enabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setAuthed(false);
          sessionStorage.removeItem("admin_pw");
        }
        setToast({ type: "err", text: data.error || "อัปเดตไม่สำเร็จ" });
        return;
      }
      await loadSheets();
    } catch {
      setToast({ type: "err", text: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" });
    } finally {
      setBusyId(null);
    }
  }

  async function handleRefresh(sheet: SheetSource) {
    setBusyId(sheet.id);
    setToast(null);
    try {
      const res = await fetch(`/api/sheets/${sheet.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify({ refresh: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setAuthed(false);
          sessionStorage.removeItem("admin_pw");
        }
        setToast({ type: "err", text: data.error || "ซิงค์ไม่สำเร็จ" });
        return;
      }
      setToast({
        type: "ok",
        text: `ซิงค์ข้อมูล "${sheet.title}" แล้ว (นักเรียน ${data.stats?.studentCount ?? 0} คน)`,
      });
      await loadSheets();
    } catch {
      setToast({ type: "err", text: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(sheet: SheetSource) {
    if (!confirm(`ต้องการลบ "${sheet.title}" ออกจากระบบกลางหรือไม่? (ตัว Google Sheet ต้นฉบับจะไม่ถูกลบ)`)) {
      return;
    }
    setBusyId(sheet.id);
    setToast(null);
    try {
      const res = await fetch(`/api/sheets/${sheet.id}`, {
        method: "DELETE",
        headers: { "x-admin-password": password },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setAuthed(false);
          sessionStorage.removeItem("admin_pw");
        }
        setToast({ type: "err", text: data.error || "ลบไม่สำเร็จ" });
        return;
      }
      setToast({ type: "ok", text: `ลบ "${sheet.title}" ออกจากระบบกลางแล้ว` });
      await loadSheets();
    } catch {
      setToast({ type: "err", text: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">ระบบหลังบ้าน (Admin)</h1>
              <p className="text-xs text-slate-500">จัดการลิงก์ Google Sheets สำหรับดึงคะแนนเข้าสู่ระบบกลาง</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              หน้าดูคะแนน
            </Link>
            {authed && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                ออกจากระบบ
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {!authed ? (
          <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2 text-slate-900">
              <Lock className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-semibold">เข้าสู่ระบบผู้ดูแล</h2>
            </div>
            <p className="mb-4 text-sm text-slate-500">
              กรอกรหัสผ่านผู้ดูแลระบบเพื่อเพิ่มหรือจัดการลิงก์ Google Sheets
            </p>
            <form onSubmit={handleLogin} className="space-y-3">
              {authError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {authError}
                </div>
              )}
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="รหัสผ่านผู้ดูแลระบบ"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                เข้าสู่ระบบ
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {toast && (
              <div
                className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
                  toast.type === "ok"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {toast.type === "ok" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{toast.text}</span>
              </div>
            )}

            {/* Add Sheet Form */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-1 text-base font-bold text-slate-900">
                เพิ่ม Google Sheet ใหม่ (จากไฟล์สำเนา)
              </h2>
              <p className="mb-4 text-sm text-slate-500">
                วางลิงก์ Google Sheet ที่แชร์แบบ &ldquo;ทุกคนที่มีลิงก์ดูได้&rdquo; ระบบจะอ่านชื่อวิชา ปีการศึกษา และภาคเรียนจากแท็บ <code className="rounded bg-slate-100 px-1">SETTINGS</code> และ <code className="rounded bg-slate-100 px-1">SCORE_ENTRY</code> ให้อัตโนมัติ
              </p>
              <form onSubmit={handleAddSheet} className="grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  <div className="relative">
                    <Link2 className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={newUrl}
                      onChange={(e) => setNewUrl(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="ชื่อเรียก (ไม่บังคับ)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    {submitting ? "กำลังตรวจ..." : "เพิ่มชีท"}
                  </button>
                </div>
              </form>
            </section>

            {/* Connected Sheets List */}
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <h2 className="text-base font-bold text-slate-900">
                  รายการชีทที่เชื่อมต่อ ({sheets.length})
                </h2>
                <button
                  onClick={loadSheets}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  โหลดรายการ
                </button>
              </div>

              {loading ? (
                <div className="p-8 text-center text-sm text-slate-500">กำลังโหลด...</div>
              ) : sheets.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  ยังไม่มี Google Sheet ในระบบ กรุณาวางลิงก์ด้านบนเพื่อเริ่มต้น
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {sheets.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{s.title}</span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              s.enabled
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {s.enabled ? "เปิดแสดงผล" : "ปิดชั่วคราว"}
                          </span>
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                            ภาคเรียน {s.term}/{s.academicYear}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600">
                          {s.subject} • {s.level}
                        </p>
                        <p className="text-xs text-slate-400">
                          ID: {s.spreadsheetId}
                          {s.lastSyncedAt &&
                            ` • ซิงค์ล่าสุด: ${new Date(s.lastSyncedAt).toLocaleString("th-TH")}`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          เปิดชีท
                        </a>
                        <button
                          disabled={busyId === s.id}
                          onClick={() => handleRefresh(s)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${busyId === s.id ? "animate-spin" : ""}`} />
                          ซิงค์
                        </button>
                        <button
                          disabled={busyId === s.id}
                          onClick={() => handleToggle(s)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          {s.enabled ? "ปิดใช้งาน" : "เปิดใช้งาน"}
                        </button>
                        <button
                          disabled={busyId === s.id}
                          onClick={() => handleDelete(s)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          ลบ
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
