import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { clearSheetCache, getParsedSheetData } from "@/lib/sheet-parser";
import { readSheetSources, writeSheetSources } from "@/lib/store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "รหัสผ่านผู้ดูแลระบบไม่ถูกต้อง" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      enabled?: boolean;
      title?: string;
      refresh?: boolean;
    };

    const sources = await readSheetSources();
    const idx = sources.findIndex((s) => s.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "ไม่พบรายการชีทนี้" }, { status: 404 });
    }

    if (typeof body.enabled === "boolean") {
      sources[idx].enabled = body.enabled;
    }
    if (typeof body.title === "string" && body.title.trim()) {
      sources[idx].title = body.title.trim();
    }

    let stats: { studentCount: number; rooms: string[] } | undefined;
    if (body.refresh) {
      clearSheetCache(id);
      const parsed = await getParsedSheetData(sources[idx], true);
      sources[idx].subject = parsed.students[0]?.subject || sources[idx].subject;
      sources[idx].level = parsed.students[0]?.level || sources[idx].level;
      sources[idx].academicYear = parsed.students[0]?.academicYear || sources[idx].academicYear;
      sources[idx].term = parsed.students[0]?.term || sources[idx].term;
      sources[idx].lastSyncedAt = new Date().toISOString();
      stats = { studentCount: parsed.studentCount, rooms: parsed.rooms };
    }

    await writeSheetSources(sources);
    return NextResponse.json({ sheet: sources[idx], stats });
  } catch (err) {
    const message = err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการอัปเดตข้อมูล";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "รหัสผ่านผู้ดูแลระบบไม่ถูกต้อง" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const sources = await readSheetSources();
    const filtered = sources.filter((s) => s.id !== id);
    if (filtered.length === sources.length) {
      return NextResponse.json({ error: "ไม่พบรายการชีทนี้" }, { status: 404 });
    }

    await writeSheetSources(filtered);
    clearSheetCache(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการลบข้อมูล";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
