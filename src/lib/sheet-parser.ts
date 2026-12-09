import { fetchSheetGrid } from "./sheet-fetcher";
import { AssignmentScore, ParsedSheetData, SheetSource, StudentSubjectRecord } from "./types";

const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes
const sheetCache = new Map<string, ParsedSheetData>();

function cell(grid: string[][], row: number, col: number): string {
  return grid[row]?.[col]?.trim() ?? "";
}

function findHeaderCol(headerRow: string[], keywords: string[]): number {
  for (let i = 0; i < headerRow.length; i++) {
    const val = (headerRow[i] ?? "").trim();
    if (keywords.some((k) => val.includes(k))) return i;
  }
  return -1;
}

export function clearSheetCache(sheetId?: string) {
  if (sheetId) {
    sheetCache.delete(sheetId);
  } else {
    sheetCache.clear();
  }
}

export async function inspectSpreadsheetMetadata(spreadsheetId: string): Promise<{
  subject: string;
  level: string;
  academicYear: string;
  term: string;
  teacher: string;
  studentCount: number;
  rooms: string[];
}> {
  const [settingsGrid, scoreGrid] = await Promise.all([
    fetchSheetGrid(spreadsheetId, "SETTINGS"),
    fetchSheetGrid(spreadsheetId, "SCORE_ENTRY"),
  ]);

  const academicYear = cell(settingsGrid, 0, 1);
  const term = cell(settingsGrid, 1, 1);
  const subject = cell(scoreGrid, 1, 0) || "ไม่ระบุรายวิชา";
  const level = cell(scoreGrid, 2, 0) || "";
  const teacher = cell(scoreGrid, 3, 0) || "";

  const roomSet = new Set<string>();
  let studentCount = 0;
  for (let r = 5; r < scoreGrid.length; r++) {
    const sid = cell(scoreGrid, r, 1);
    if (!sid) continue;
    studentCount++;
    const rm = cell(scoreGrid, r, 5);
    if (rm) roomSet.add(rm);
  }

  return {
    subject,
    level,
    academicYear,
    term,
    teacher,
    studentCount,
    rooms: Array.from(roomSet).sort(),
  };
}

export async function getParsedSheetData(
  source: SheetSource,
  forceRefresh = false
): Promise<ParsedSheetData> {
  const cached = sheetCache.get(source.id);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  const [settingsGrid, scoreGrid, attendanceGrid, workGrid] = await Promise.all([
    fetchSheetGrid(source.spreadsheetId, "SETTINGS"),
    fetchSheetGrid(source.spreadsheetId, "SCORE_ENTRY"),
    fetchSheetGrid(source.spreadsheetId, "ATTENDANCE").catch(() => [] as string[][]),
    fetchSheetGrid(source.spreadsheetId, "เช็กส่งงาน").catch(() => [] as string[][]),
  ]);

  const academicYear = cell(settingsGrid, 0, 1) || source.academicYear;
  const term = cell(settingsGrid, 1, 1) || source.term;
  const subject = cell(scoreGrid, 1, 0) || source.subject;
  const level = cell(scoreGrid, 2, 0) || source.level;
  const teacher = cell(scoreGrid, 3, 0) || source.teacher;

  const weights = {
    preMidterm: cell(scoreGrid, 0, 26),  // AA1
    postMidterm: cell(scoreGrid, 0, 27), // AB1
    midtermExam: cell(scoreGrid, 0, 28), // AC1
    finalExam: cell(scoreGrid, 0, 29),   // AD1
  };

  // Build attendance lookup by studentId (col B = index 1), header-aware for rate & status
  const attMap = new Map<string, { rate: string; status: string }>();
  if (attendanceGrid.length > 3) {
    const attHeader = attendanceGrid[2] ?? [];
    const rateCol = findHeaderCol(attHeader, ["เวลาเรียน"]);
    const statusCol = findHeaderCol(attHeader, ["สถานะ"]);
    for (let r = 3; r < attendanceGrid.length; r++) {
      const sid = cell(attendanceGrid, r, 1);
      if (!sid) continue;
      const rawRate = rateCol >= 0 ? cell(attendanceGrid, r, rateCol) : "";
      const rate = rawRate && !rawRate.endsWith("%") && !isNaN(Number(rawRate))
        ? `${rawRate}%`
        : rawRate;
      const status = statusCol >= 0 ? cell(attendanceGrid, r, statusCol) : "";
      attMap.set(sid, { rate, status });
    }
  }

  // Build work-submission lookup by studentId (col B = index 1)
  const workMap = new Map<
    string,
    { missing: string; items: Array<boolean | null> }
  >();
  if (workGrid.length > 5) {
    const workHeader = workGrid[4] ?? [];
    const missingCol = findHeaderCol(workHeader, ["งานที่ยังไม่ส่ง"]);
    for (let r = 5; r < workGrid.length; r++) {
      const sid = cell(workGrid, r, 1);
      if (!sid) continue;
      const items: Array<boolean | null> = [];
      for (let c = 6; c <= 25; c++) {
        const val = cell(workGrid, r, c).toUpperCase();
        if (val === "TRUE") items.push(true);
        else if (val === "FALSE") items.push(false);
        else items.push(null);
      }
      const missing = missingCol >= 0 ? cell(workGrid, r, missingCol) : "";
      workMap.set(sid, { missing, items });
    }
  }

  const students: StudentSubjectRecord[] = [];
  const roomSet = new Set<string>();

  for (let r = 5; r < scoreGrid.length; r++) {
    const sid = cell(scoreGrid, r, 1);
    if (!sid) continue;

    const room = cell(scoreGrid, r, 5);
    if (room) roomSet.add(room);

    const prefix = cell(scoreGrid, r, 2);
    const firstName = cell(scoreGrid, r, 3);
    const lastName = cell(scoreGrid, r, 4);
    const fullName = `${prefix}${firstName} ${lastName}`.trim();

    const att = attMap.get(sid);
    const work = workMap.get(sid);

    const assignments: AssignmentScore[] = [];
    for (let i = 0; i < 20; i++) {
      const col = 6 + i; // G..Z
      const maxRaw = cell(scoreGrid, 0, col);
      const name = cell(scoreGrid, 1, col);
      const maxScore = maxRaw !== "" && !isNaN(Number(maxRaw)) ? Number(maxRaw) : null;
      if (maxScore === null && !name) continue;
      assignments.push({
        index: i + 1,
        name: name || `งานที่ ${i + 1}`,
        maxScore,
        score: cell(scoreGrid, r, col),
        submitted: work?.items[i] ?? null,
      });
    }

    students.push({
      sheetId: source.id,
      spreadsheetId: source.spreadsheetId,
      sheetTitle: source.title,
      subject,
      level,
      academicYear,
      term,
      teacher,
      studentId: sid,
      number: cell(scoreGrid, r, 0),
      prefix,
      firstName,
      lastName,
      fullName,
      room,
      preMidterm: cell(scoreGrid, r, 26),
      postMidterm: cell(scoreGrid, r, 27),
      midtermExam: cell(scoreGrid, r, 28),
      finalExam: cell(scoreGrid, r, 29),
      totalScore: cell(scoreGrid, r, 30),
      grade: cell(scoreGrid, r, 31),
      attendanceRate: att?.rate || "",
      attendanceStatus: cell(scoreGrid, r, 32) || att?.status || "",
      finalGrade: cell(scoreGrid, r, 33),
      missingAssignments: work?.missing || "",
      assignments,
      weights,
    });
  }

  const result: ParsedSheetData = {
    source,
    fetchedAt: Date.now(),
    studentCount: students.length,
    rooms: Array.from(roomSet).sort(),
    students,
  };

  sheetCache.set(source.id, result);
  return result;
}
