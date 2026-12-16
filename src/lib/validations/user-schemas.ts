import { z } from "zod";
import type { OrgLevelCode, TrackerRoleKey } from "@/lib/domain/directory-import-design";

export const TRACKER_ROLE_VALUES = [
  "import",
  "mdsg",
  "evp",
  "designer",
  "photographer",
  "mgmt",
  "admin",
] as const satisfies readonly TrackerRoleKey[];

export const ORG_LEVEL_VALUES = [
  "SR_MGR",
  "DIV",
  "DM",
  "GM",
  "VP",
  "EVP",
  "TEAM",
] as const satisfies readonly OrgLevelCode[];

const optionalTrimmed = z
  .string()
  .trim()
  .max(250)
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined));

const baseUserFields = {
  email: z
    .string()
    .trim()
    .email("รูปแบบ Email ไม่ถูกต้อง")
    .transform((v) => v.toLowerCase()),
  fullName: z.string().trim().min(1, "กรุณาระบุชื่อ-นามสกุล").max(160),
  nickname: z.string().trim().min(1, "กรุณาระบุชื่อเล่น").max(120).optional(),
  displayName: z.string().trim().min(1, "กรุณาระบุชื่อเล่น").max(120).optional(),
  jobTitle: optionalTrimmed,
  role: z.enum(TRACKER_ROLE_VALUES),
  orgLevel: z.enum(ORG_LEVEL_VALUES).default("DM"),
  groupName: optionalTrimmed,
  teamName: optionalTrimmed,
  productGroup: optionalTrimmed,
  sdeptCodes: z.array(z.number().int().positive()).default([]),
  isAdmin: z.boolean().default(false),
  isActive: z.boolean().default(true),
};

export const createUserSchema = z
  .object(baseUserFields)
  .refine((d) => Boolean(d.nickname || d.displayName), {
    message: "กรุณาระบุชื่อเล่น",
    path: ["nickname"],
  })
  .transform((d) => {
    const resolvedName = (d.nickname ?? d.displayName ?? "").trim();
    return {
      ...d,
      nickname: resolvedName,
      displayName: resolvedName,
      isAdmin: d.role === "admin",
    };
  });

export const updateUserSchema = z
  .object(baseUserFields)
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: "ต้องมีอย่างน้อย 1 ฟิลด์สำหรับแก้ไข",
  })
  .transform((d) => {
    const resolved = d.nickname ?? d.displayName;
    if (resolved !== undefined) {
      return { ...d, nickname: resolved, displayName: resolved };
    }
    return d;
  });

export const setUserRoleSchema = z
  .object({
    role: z.enum(TRACKER_ROLE_VALUES),
    orgLevel: z.enum(ORG_LEVEL_VALUES),
    isAdmin: z.boolean().optional(),
  })
  .transform((d) => ({
    role: d.role,
    orgLevel: d.orgLevel,
    isAdmin: d.role === "admin",
  }));

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type SetUserRoleInput = z.infer<typeof setUserRoleSchema>;

export function isAdminRole(role?: string | null): boolean {
  return role?.toLowerCase() === "admin";
}
