const gidCache = new Map<string, Record<string, string>>();

function parseCsv(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field.trim());
        field = "";
      } else if (ch === "\r") {
        if (csvText[i + 1] === "\n") i++;
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = "";
      } else if (ch === "\n") {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }
  return rows;
}

async function getSheetGidMap(spreadsheetId: string): Promise<Record<string, string>> {
  const cached = gidCache.get(spreadsheetId);
  if (cached) return cached;

  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/htmlview`;
  const res = await fetch(url, {
    cache: "no-store",
    headers: { "User-Agent": "SmartGradePortal/1.0" },
  });

  if (!res.ok) {
    throw new Error(
      `ไม่สามารถเปิด Google Sheet ได้ (HTTP ${res.status}) — กรุณาตรวจสอบว่าแชร์ชีทแบบ "ทุกคนที่มีลิงก์ดูได้"`
    );
  }

  const html = await res.text();
  const map: Record<string, string> = {};

  // Google Sheets htmlview embeds items.push({name: "...", pageUrl: "...", gid: "..."})
  const regex = /items\.push\(\{name:\s*"([^"]+)"[^}]*?gid:\s*"(\d+)"/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const rawName = match[1].replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    );
    map[rawName] = match[2];
  }

  if (Object.keys(map).length === 0) {
    throw new Error(
      "ไม่พบรายชื่อแท็บใน Google Sheet — กรุณาตรวจสอบสิทธิ์การแชร์แบบ 'ทุกคนที่มีลิงก์ดูได้'"
    );
  }

  gidCache.set(spreadsheetId, map);
  return map;
}

/**
 * Fetches a sheet tab as a 2D array of display strings via CSV export.
 * Preserves exact row positions, text, and numbers without gviz type-guessing issues.
 */
export async function fetchSheetGrid(
  spreadsheetId: string,
  sheetName: string
): Promise<string[][]> {
  const gidMap = await getSheetGidMap(spreadsheetId);
  const gid = gidMap[sheetName];
  if (!gid) {
    throw new Error(`ไม่พบแท็บ "${sheetName}" ใน Google Sheet นี้`);
  }

  const csvUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
    spreadsheetId
  )}/export?format=csv&gid=${encodeURIComponent(gid)}`;

  const res = await fetch(csvUrl, {
    cache: "no-store",
    headers: { "User-Agent": "SmartGradePortal/1.0" },
  });

  if (!res.ok) {
    throw new Error(`ไม่สามารถดึงข้อมูลแท็บ "${sheetName}" ได้ (HTTP ${res.status})`);
  }

  const csvText = await res.text();
  return parseCsv(csvText);
}
