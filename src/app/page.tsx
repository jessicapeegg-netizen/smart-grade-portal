"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  GraduationCap,
  Search,
  Settings,
  UserCheck,
  XCircle,
} from "lucide-react";
import type { StudentSubjectRecord } from "@/lib/types";

interface SearchResult {
  student: {
    studentId: string;
    fullName: string;
    room: string;
    level: string;
  } | null;
  records: StudentSubjectRecord[];
  warnings?: string[];
  message?: string;
}

export default function HomePage() {
  const [studentId, setStudentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const id = studentId.trim();
    if (!id) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/student?studentId=${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "เกิดข้อผิดพลาดในการค้นหา");
        return;
      }
      setResult(data);
      if (data.records?.length === 1) {
        setExpanded({ [data.records[0].sheetId]: true });
      }
    } catch {
      setError("ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  }

  function gradeBadgeColor(grade: string) {
    if (grade === "มส." || grade === "ร") return "bg-rose-100 text-rose-800 border-rose-200";
    const num = Number(grade);
    if (!isNaN(num) && num >= 3) return "bg-emerald-100 text-emerald-800 border-emerald-200";
    if (!isNaN(num) && num >= 2) return "bg-amber-100 text-amber-800 border-amber-200";
    if (grade === "0") return "bg-rose-100 text-rose-800 border-rose-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/70 via-slate-50 to-slate-50">
      {/* Top Navbar */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                Smart Grade Portal
              </h1>
              <p className="text-xs text-slate-500">
                ระบบตรวจสอบคะแนน เวลาเรียน และผลการเรียนออนไลน์
              </p>
            </div>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 sm:text-sm"
          >
            <Settings className="h-4 w-4" />
            หลังบ้าน
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
        {/* Search Hero */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
              ตรวจสอบผลการเรียนรายบุคคล
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              กรอกรหัสประจำตัวนักเรียนเพื่อดูคะแนนเก็บ คะแนนสอบ เวลาเรียน และงานที่ค้างส่ง
            </p>

            <form onSubmit={handleSearch} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="กรอกรหัสนักเรียน เช่น 13037 หรือ 13277"
                  className="w-full rounded-2xl border border-slate-300 bg-slate-50/50 py-3 pl-11 pr-4 text-base outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="rounded-2xl bg-indigo-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? "กำลังค้นหา..." : "ดูคะแนน"}
              </button>
            </form>
          </div>
        </section>

        {error && (
          <div className="mt-6 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <XCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && !result.student && (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-800">
            {result.message || "ไม่พบข้อมูลนักเรียน"}
          </div>
        )}

        {result?.student && (
          <div className="mt-8 space-y-6">
            {/* Student Profile Header */}
            <div className="flex flex-col gap-3 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
                  <UserCheck className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {result.student.fullName}
                  </h3>
                  <p className="text-sm text-slate-500">
                    รหัสนักเรียน: <span className="font-semibold text-slate-700">{result.student.studentId}</span> • ห้อง{" "}
                    <span className="font-semibold text-slate-700">{result.student.room}</span>
                  </p>
                </div>
              </div>
              <div className="text-xs text-slate-500">
                พบ {result.records.length} รายวิชาที่เปิดแสดงผล
              </div>
            </div>

            {/* Subject Cards */}
            {result.records.map((rec) => {
              const isOpen = !!expanded[rec.sheetId];
              return (
                <article
                  key={rec.sheetId}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-indigo-600" />
                          <h4 className="text-base font-bold text-slate-900">
                            {rec.subject}
                          </h4>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          ภาคเรียนที่ {rec.term} ปีการศึกษา {rec.academicYear} • {rec.teacher}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-xl border px-3 py-1 text-sm font-bold ${gradeBadgeColor(
                            rec.finalGrade || rec.grade
                          )}`}
                        >
                          เกรดสุดท้าย: {rec.finalGrade || rec.grade || "-"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Score KPI Grid */}
                  <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-6">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">ก่อนกลางภาค ({rec.weights.preMidterm || "-"})</p>
                      <p className="mt-1 text-lg font-bold text-slate-900">{rec.preMidterm || "0"}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">หลังกลางภาค ({rec.weights.postMidterm || "-"})</p>
                      <p className="mt-1 text-lg font-bold text-slate-900">{rec.postMidterm || "0"}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">สอบกลางภาค ({rec.weights.midtermExam || "-"})</p>
                      <p className="mt-1 text-lg font-bold text-slate-900">{rec.midtermExam || "-"}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">สอบปลายภาค ({rec.weights.finalExam || "-"})</p>
                      <p className="mt-1 text-lg font-bold text-slate-900">{rec.finalExam || "-"}</p>
                    </div>
                    <div className="rounded-xl bg-indigo-50 p-3">
                      <p className="text-xs text-indigo-700">คะแนนรวม</p>
                      <p className="mt-1 text-lg font-bold text-indigo-900">{rec.totalScore || "0"}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> เวลาเรียน
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {rec.attendanceRate || "-"}
                        {rec.attendanceStatus && (
                          <span className="ml-1.5 text-xs font-medium text-slate-500">
                            ({rec.attendanceStatus})
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Missing Assignments Alert */}
                  {rec.missingAssignments && rec.missingAssignments !== "ไม่มีงานค้าง" && (
                    <div className="mx-5 mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:text-sm">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <div>
                        <span className="font-semibold">งานที่ยังไม่ส่ง: </span>
                        <span>{rec.missingAssignments}</span>
                      </div>
                    </div>
                  )}

                  {/* Toggle Assignment Details */}
                  <div className="border-t border-slate-100 px-5 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded((prev) => ({ ...prev, [rec.sheetId]: !isOpen }))
                      }
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      {isOpen ? (
                        <>
                          <ChevronUp className="h-4 w-4" />
                          ซ่อนรายละเอียดคะแนนรายชิ้น ({rec.assignments.length} งาน)
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-4 w-4" />
                          ดูรายละเอียดคะแนนรายชิ้น ({rec.assignments.length} งาน)
                        </>
                      )}
                    </button>

                    {isOpen && (
                      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 text-xs text-slate-600">
                            <tr>
                              <th className="px-3 py-2.5">งานที่</th>
                              <th className="px-3 py-2.5">ชื่องาน</th>
                              <th className="px-3 py-2.5 text-right">คะแนนเต็ม</th>
                              <th className="px-3 py-2.5 text-right">คะแนนที่ได้</th>
                              <th className="px-3 py-2.5 text-center">สถานะส่งงาน</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {rec.assignments.map((a, idx) => (
                              <tr key={a.index} className="hover:bg-slate-50/60">
                                <td className="px-3 py-2 text-slate-500">{idx + 1}</td>
                                <td className="px-3 py-2 font-medium text-slate-800">{a.name}</td>
                                <td className="px-3 py-2 text-right text-slate-500">
                                  {a.maxScore ?? "-"}
                                </td>
                                <td className="px-3 py-2 text-right font-semibold text-slate-900">
                                  {a.score || "-"}
                                </td>
                                <td className="px-3 py-2 text-center">
                                  {a.submitted === true ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                                      <CheckCircle2 className="h-3.5 w-3.5" /> ส่งแล้ว
                                    </span>
                                  ) : a.submitted === false ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
                                      <XCircle className="h-3.5 w-3.5" /> ยังไม่ส่ง
                                    </span>
                                  ) : (
                                    <span className="text-xs text-slate-400">-</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
