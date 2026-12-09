import { NextRequest } from "next/server";

export function isAdminAuthorized(req: NextRequest): boolean {
  const expected = process.env.ADMIN_PASSWORD || "1234";
  const provided = req.headers.get("x-admin-password") || "";
  return provided === expected;
}
