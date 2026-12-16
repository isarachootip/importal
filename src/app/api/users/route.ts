import { NextRequest } from "next/server";
import { assertAdminSession } from "@/lib/auth/session";
import { ApiError, handleApiError, jsonOk } from "@/lib/services/api-helpers";
import { createUserRecord, listAllUsers } from "@/lib/services/user-service";
import { createUserSchema } from "@/lib/validations/user-schemas";

export const dynamic = "force-dynamic";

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
    await assertAdminSession();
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
