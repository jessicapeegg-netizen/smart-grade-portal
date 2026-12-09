import fs from "fs/promises";
import path from "path";
import { SheetSource } from "./types";

const DATA_FILE = path.join(process.cwd(), "data", "sheets.json");

function getGitHubConfig() {
  const token = process.env.GITHUB_TOKEN?.trim();
  const repo = process.env.GITHUB_REPO?.trim(); // e.g. "jessicapeegg-netizen/smart-grade-portal"
  const branch = process.env.GITHUB_BRANCH?.trim() || "main";
  return token && repo ? { token, repo, branch } : null;
}

export async function readSheetSources(): Promise<SheetSource[]> {
  const gh = getGitHubConfig();
  if (gh) {
    try {
      const res = await fetch(
        `https://api.github.com/repos/${gh.repo}/contents/data/sheets.json?ref=${gh.branch}`,
        {
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${gh.token}`,
            Accept: "application/vnd.github+json",
          },
        }
      );
      if (res.ok) {
        const json = (await res.json()) as { content?: string };
        if (json.content) {
          const decoded = Buffer.from(json.content, "base64").toString("utf-8");
          const parsed = JSON.parse(decoded);
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch {
      // Fallback to local file if GitHub fetch fails
    }
  }

  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function writeSheetSources(sources: SheetSource[]): Promise<void> {
  const content = JSON.stringify(sources, null, 2);
  const gh = getGitHubConfig();

  if (gh) {
    const apiUrl = `https://api.github.com/repos/${gh.repo}/contents/data/sheets.json`;
    const getRes = await fetch(`${apiUrl}?ref=${gh.branch}`, {
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${gh.token}`,
        Accept: "application/vnd.github+json",
      },
    });
    let sha: string | undefined;
    if (getRes.ok) {
      const existing = (await getRes.json()) as { sha?: string };
      sha = existing.sha;
    }

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${gh.token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: "Update data/sheets.json via Admin Portal",
        content: Buffer.from(content, "utf-8").toString("base64"),
        branch: gh.branch,
        ...(sha ? { sha } : {}),
      }),
    });

    if (!putRes.ok) {
      const errText = await putRes.text();
      throw new Error(`บันทึกข้อมูลลง GitHub ไม่สำเร็จ (${putRes.status}): ${errText}`);
    }
    return;
  }

  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, content, "utf-8");
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      throw new Error(
        "บน Vercel ไม่สามารถแก้ไขไฟล์ data/sheets.json โดยตรงได้ — กรุณาตั้งค่า GITHUB_TOKEN และ GITHUB_REPO ใน Vercel Environment Variables หรือแก้ไขไฟล์ data/sheets.json บน GitHub"
      );
    }
    throw err;
  }
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}
