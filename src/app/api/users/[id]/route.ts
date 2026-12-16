import { NextRequest } from "next/server";
import { assertAdminSession } from "@/lib/auth/session";
import { ApiError, handleApiError, jsonOk } from "@/lib/services/api-helpers";
import { deleteOrDeactivateUser, updateUserRecord } from "@/lib/services/user-service";
import { updateUserSchema } from "@/lib/validations/user-schemas";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await assertAdminSession();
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
    await assertAdminSession();
    const { id } = await context.params;
    const result = await deleteOrDeactivateUser(id);
    return jsonOk(result);
  } catch (err) {
    return handleApiError(err);
  }
}
