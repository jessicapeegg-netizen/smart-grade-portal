import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { clearSheetCache, inspectSpreadsheetMetadata } from "@/lib/sheet-parser";
import { extractSpreadsheetId, readSheetSources, writeSheetSources } from "@/lib/store";
import { SheetSource } from "@/lib/types";

export async function GET() {
  const sources = await readSheetSources();
  return NextResponse.json({ sheets: sources });
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "รหัสผ่านผู้ดูแลระบบไม่ถูกต้อง" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { url?: string; title?: string };
    const rawUrl = (body.url || "").trim();
    const spreadsheetId = extractSpreadsheetId(rawUrl);

    if (!spreadsheetId) {
      return NextResponse.json(
        { error: "ลิงก์หรือ Spreadsheet ID ไม่ถูกต้อง กรุณาวางลิงก์ Google Sheet เต็ม" },
        { status: 400 }
      );
    }

    const sources = await readSheetSources();
    if (sources.some((s) => s.spreadsheetId === spreadsheetId)) {
      return NextResponse.json(
        { error: "Google Sheet นี้ถูกเพิ่มไว้ในระบบแล้ว" },
        { status: 409 }
      );
    }

    const meta = await inspectSpreadsheetMetadata(spreadsheetId);
    const id = `sheet-${Date.now()}`;
    const newSource: SheetSource = {
      id,
      spreadsheetId,
      url: rawUrl.startsWith("http")
        ? rawUrl
        : `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
      title: (body.title || "").trim() || `${meta.level} ${meta.term}/${meta.academicYear}`.trim(),
      subject: meta.subject,
      level: meta.level,
      academicYear: meta.academicYear,
      term: meta.term,
      teacher: meta.teacher,
      enabled: true,
      addedAt: new Date().toISOString(),
      lastSyncedAt: new Date().toISOString(),
    };

    sources.push(newSource);
    await writeSheetSources(sources);
    clearSheetCache(id);

    return NextResponse.json(
      {
        sheet: newSource,
        stats: { studentCount: meta.studentCount, rooms: meta.rooms },
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการเชื่อมต่อ Google Sheet";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
