import { NextRequest } from "next/server";
import { getTrackerSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { ApiError, handleApiError, jsonOk } from "@/lib/services/api-helpers";
import { createUserRecord, listAllUsers } from "@/lib/services/user-service";
import { canManageUsers, createUserSchema } from "@/lib/validations/user-schemas";

export const dynamic = "force-dynamic";

async function assertCanManage() {
  const session = await getTrackerSession();
  const dbUser = await prisma.user.findUnique({
    where: { email: session.userEmail.toLowerCase() },
    select: { orgLevel: true, isTeamLead: true },
  });
  if (!canManageUsers(session.role, dbUser?.orgLevel, dbUser?.isTeamLead)) {
    throw new ApiError(403, "เฉพาะผู้บริหาร (MGMT/EVP) หรือหัวหน้าทีมเท่านั้นที่จัดการข้อมูลผู้ใช้งานได้");
  }
}

export async function GET(req: NextRequest) {
  try {
    const includeInactive = req.nextUrl.searchParams.get("includeInactive") !== "false";
    const users = await listAllUsers(includeInactive);
    return jsonOk({ users });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await assertCanManage();
    const body: unknown = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message ?? "ข้อมูลผู้ใช้งานไม่ถูกต้อง");
    }
    const user = await createUserRecord(parsed.data);
    return jsonOk({ user }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
