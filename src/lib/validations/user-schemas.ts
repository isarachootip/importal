import { z } from "zod";
import type { OrgLevelCode, TrackerRoleKey } from "@/lib/domain/directory-import-design";

export const TRACKER_ROLE_VALUES = [
  "import",
  "mdsg",
  "evp",
  "designer",
  "photographer",
  "mgmt",
] as const satisfies readonly TrackerRoleKey[];

export const ORG_LEVEL_VALUES = [
  "DIV",
  "DM",
  "GM",
  "VP",
  "EVP",
  "TEAM",
] as const satisfies readonly OrgLevelCode[];

export const TEAM_COLOR_VALUES = ["blue", "orange", "green"] as const;

const optionalTrimmed = z
  .string()
  .trim()
  .max(250)
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined));

export const createUserSchema = z.object({
  email: z
    .string()
    .trim()
    .email("รูปแบบ Email ไม่ถูกต้อง")
    .transform((v) => v.toLowerCase()),
  fullName: z.string().trim().min(1, "กรุณาระบุชื่อ-นามสกุล").max(160),
  displayName: z.string().trim().min(1, "กรุณาระบุชื่อที่แสดง").max(120),
  nickname: optionalTrimmed,
  jobTitle: optionalTrimmed,
  role: z.enum(TRACKER_ROLE_VALUES),
  orgLevel: z.enum(ORG_LEVEL_VALUES).default("DM"),
  groupName: optionalTrimmed,
  teamName: optionalTrimmed,
  teamColor: z.enum(TEAM_COLOR_VALUES).nullable().optional(),
  isTeamLead: z.boolean().default(false),
  productGroup: optionalTrimmed,
  sdeptCodes: z.array(z.number().int().positive()).default([]),
  isActive: z.boolean().default(true),
});

export const updateUserSchema = createUserSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  { message: "ต้องมีอย่างน้อย 1 ฟิลด์สำหรับแก้ไข" }
);

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export function canManageUsers(
  role: TrackerRoleKey,
  orgLevel?: string | null,
  isTeamLead?: boolean
): boolean {
  if (role === "mgmt" || role === "evp") return true;
  if (isTeamLead) return true;
  if (orgLevel === "VP" || orgLevel === "GM" || orgLevel === "EVP") return true;
  return false;
}
