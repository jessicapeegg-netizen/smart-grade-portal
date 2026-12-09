import { NextRequest, NextResponse } from "next/server";
import { getParsedSheetData } from "@/lib/sheet-parser";
import { readSheetSources } from "@/lib/store";
import { StudentSubjectRecord } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const studentId = (searchParams.get("studentId") || "").trim();
  const yearFilter = (searchParams.get("year") || "").trim();
  const termFilter = (searchParams.get("term") || "").trim();

  if (!studentId) {
    return NextResponse.json({ error: "กรุณากรอกรหัสนักเรียน" }, { status: 400 });
  }

  const sources = await readSheetSources();
  const enabledSources = sources.filter((s) => s.enabled);

  const settled = await Promise.allSettled(
    enabledSources.map((src) => getParsedSheetData(src))
  );

  const matchedRecords: StudentSubjectRecord[] = [];
  const errors: string[] = [];

  for (let i = 0; i < settled.length; i++) {
    const res = settled[i];
    if (res.status === "rejected") {
      errors.push(`${enabledSources[i].title}: ${res.reason?.message || "โหลดไม่สำเร็จ"}`);
      continue;
    }
    const found = res.value.students.filter((st) => st.studentId === studentId);
    for (const rec of found) {
      if (yearFilter && rec.academicYear !== yearFilter) continue;
      if (termFilter && rec.term !== termFilter) continue;
      matchedRecords.push(rec);
    }
  }

  if (matchedRecords.length === 0) {
    return NextResponse.json({
      student: null,
      records: [],
      warnings: errors,
      message: `ไม่พบข้อมูลนักเรียนรหัส "${studentId}" ในรายวิชาที่เปิดใช้งาน`,
    });
  }

  const first = matchedRecords[0];
  return NextResponse.json({
    student: {
      studentId: first.studentId,
      fullName: first.fullName,
      room: first.room,
      level: first.level,
    },
    records: matchedRecords,
    warnings: errors,
  });
}
