import { NextRequest } from "next/server";
import { getTrackerSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { ApiError, handleApiError, jsonOk } from "@/lib/services/api-helpers";
import { deleteOrDeactivateUser, updateUserRecord } from "@/lib/services/user-service";
import { canManageUsers, updateUserSchema } from "@/lib/validations/user-schemas";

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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await assertCanManage();
    const { id } = await context.params;
    const body: unknown = await req.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message ?? "ข้อมูลสำหรับแก้ไขไม่ถูกต้อง");
    }
    const user = await updateUserRecord(id, parsed.data);
    return jsonOk({ user });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await assertCanManage();
    const { id } = await context.params;
    const result = await deleteOrDeactivateUser(id);
    return jsonOk(result);
  } catch (err) {
    return handleApiError(err);
  }
}
