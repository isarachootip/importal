import { z } from "zod";
import { EXCLUDE_SLA_OTHER, EXCLUDE_SLA_REMARKS } from "@/lib/domain/exclude-sla";

export const ExcludeSlaRemarkOptionSchema = z.enum(EXCLUDE_SLA_REMARKS);

export const OptionalExcludeSlaRemarkSchema = z
  .union([ExcludeSlaRemarkOptionSchema, z.literal(""), z.null()])
  .optional()
  .transform((val) => (val ? val : null));

export const OptionalExcludeSlaNoteSchema = z
  .string()
  .trim()
  .max(500, "รายละเอียดเพิ่มเติมต้องไม่เกิน 500 ตัวอักษร")
  .nullable()
  .optional()
  .transform((val) => (val ? val : ""));

export const UpdateExcludeSlaActionObjectSchema = z.object({
  kind: z.literal("updateExcludeSla"),
  excludeSlaRemark: OptionalExcludeSlaRemarkSchema,
  excludeSlaNote: OptionalExcludeSlaNoteSchema,
});

export function refineExcludeSlaFields(
  data: { excludeSlaRemark?: string | null; excludeSlaNote?: string },
  ctx: z.RefinementCtx
): void {
  if (data.excludeSlaRemark === EXCLUDE_SLA_OTHER && !(data.excludeSlaNote ?? "").trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["excludeSlaNote"],
      message: "กรุณาระบุรายละเอียดเพิ่มเติมเมื่อเลือกเหตุผล อื่นๆ",
    });
  }
}
