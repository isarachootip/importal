import { z } from "zod";
import { BU_LIST, LICENSE_LIST } from "@/lib/domain/aw-constants";
import { HTTP_URL_REGEX, MAX_FOLDER_LINKS } from "@/lib/domain/folder-links";
import {
  OptionalExcludeSlaNoteSchema,
  OptionalExcludeSlaRemarkSchema,
  refineExcludeSlaFields,
  UpdateExcludeSlaActionObjectSchema,
} from "./exclude-sla-schema";
import { TRACKER_ROLE_VALUES } from "./user-schemas";

const FolderUrlSchema = z
  .string()
  .trim()
  .regex(HTTP_URL_REGEX, "กรุณากรอก Link Share Folder (ขึ้นต้นด้วย http:// หรือ https://)");

export const SubDraftSchema = z.object({
  label: z.string().trim().max(120).default(""),
  url: FolderUrlSchema,
  note: z.string().trim().max(300).default(""),
});

export const JobFormSchema = z
  .object({
    pi: z.string().trim().min(1, "กรุณาระบุเลขที่ PI (จาก Supplier)").max(80, "เลขที่ PI ยาวเกิน 80 ตัวอักษร"),
    piDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "กรุณาระบุ PI approval date"),
    bu: z.enum(BU_LIST),
    supplier: z.string().trim().min(1, "กรุณาระบุชื่อ Supplier").max(160),
    brand: z.string().trim().min(1, "กรุณาเลือก House Brand").max(120),
    pattern: z.number().int().min(2).max(5),
    sdepts: z.array(z.number().int().positive()).min(1, "กรุณาเลือก Sdept & Sdept Name 1").max(3),
    items: z.number().int().min(1).max(10000),
    license: z.enum(LICENSE_LIST),
    designer: z.string().trim().min(1),
    brief: z.enum(["Y", "N"], { errorMap: () => ({ message: "กรุณาเลือกว่าต้องประชุม Brief กับ Designer หรือไม่ (Y/N)" }) }),
    packages: z.array(z.string().trim().min(1)).default([]),
    folder: FolderUrlSchema.optional(),
    folders: z.array(FolderUrlSchema).min(1).max(MAX_FOLDER_LINKS).optional(),
    subDrafts: z.array(SubDraftSchema).min(1).max(MAX_FOLDER_LINKS).optional(),
    draftKey: z.string().trim().min(1).max(160).optional(),
  })
  .refine((v) => new Set(v.sdepts).size === v.sdepts.length, { message: "เลือก Sdept ซ้ำกัน", path: ["sdepts"] })
  .refine((v) => Boolean(v.subDrafts?.length || v.folders?.length || v.folder), {
    message: "กรุณากรอก Link Share Folder อย่างน้อย 1 ลิงก์ (ขึ้นต้นด้วย http:// หรือ https://)",
    path: ["folders"],
  })
  .refine(
    (v) => {
      const urls = v.subDrafts?.map((s) => s.url) ?? v.folders;
      return !urls || new Set(urls).size === urls.length;
    },
    { message: "มี Link Share Folder ซ้ำกัน กรุณาตรวจสอบอีกครั้ง", path: ["folders"] }
  )
  .transform((v) => {
    const subDrafts = v.subDrafts?.length
      ? v.subDrafts.map((s, idx) => ({ label: s.label || `ร่างย่อย ${idx + 1}`, url: s.url, note: s.note }))
      : (v.folders?.length ? v.folders : [v.folder!]).map((url, idx) => ({ label: `ร่างย่อย ${idx + 1}`, url, note: "" }));
    const folders = subDrafts.map((s) => s.url);
    return { ...v, folder: folders[0]!, folders, subDrafts };
  });

const UploadedFileMetaSchema = z.object({
  name: z.string().min(1),
  storageKey: z.string().nullable().optional(),
  mimeType: z.string().nullable().optional(),
  sizeBytes: z.number().int().nonnegative().nullable().optional(),
});

const SkuEntrySchema = z.object({
  sku: z.string().trim().min(1),
  created: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
});

export const TransitionActionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("check"),
    designer: z.string().trim().min(1),
    brief: z.enum(["Y", "N"]),
    availablePhoto: z.enum(["Yes", "No"]),
    missingItems: z.array(z.string()),
    note: z.string().max(1000).default(""),
  }),
  z.object({ kind: z.literal("photo"), note: z.string().max(1000).default("") }),
  z.object({ kind: z.literal("more"), note: z.string().max(1000).default("") }),
  z.object({
    kind: z.literal("draft"),
    linkUrl: z.string().trim().optional().default(""),
    uploadedFiles: z.array(UploadedFileMetaSchema).default([]),
    note: z.string().max(1000).default(""),
  }),
  z.object({
    kind: z.literal("imp"),
    result: z.enum(["pass", "fail"]),
    reason: z.string().optional().default(""),
    linkUrl: z.string().trim().optional().default(""),
    uploadedFiles: z.array(UploadedFileMetaSchema).default([]),
    note: z.string().max(1000).default(""),
  }),
  z.object({
    kind: z.literal("mdsg"),
    result: z.enum(["pass", "fail"]),
    reason: z.string().optional().default(""),
    reviewerComments: z.array(z.string()).default([]),
    linkUrl: z.string().trim().optional().default(""),
    uploadedFiles: z.array(UploadedFileMetaSchema).default([]),
    note: z.string().max(1000).default(""),
  }),
  z.object({
    kind: z.literal("present"),
    linkUrl: z.string().trim().optional().default(""),
    uploadedFiles: z.array(UploadedFileMetaSchema).default([]),
    note: z.string().max(1000).default(""),
  }),
  z.object({
    kind: z.literal("evp"),
    result: z.enum(["pass", "fail"]),
    reason: z.string().optional().default(""),
    linkUrl: z.string().trim().optional().default(""),
    uploadedFiles: z.array(UploadedFileMetaSchema).default([]),
    note: z.string().max(1000).default(""),
  }),
  z.object({
    kind: z.literal("evpfix"),
    linkUrl: z.string().trim().optional().default(""),
    uploadedFiles: z.array(UploadedFileMetaSchema).default([]),
    note: z.string().max(1000).default(""),
  }),
  z.object({
    kind: z.literal("final"),
    uploadedFiles: z.array(UploadedFileMetaSchema).default([]),
    note: z.string().max(1000).default(""),
  }),
  z.object({
    kind: z.literal("factory"),
    leadtime: z.number().int().min(1).max(365),
    poNumber: z.string().trim().max(80).optional().default(""),
    skuFileName: z.string().trim().min(1),
    skuStorageKey: z.string().nullable().optional(),
    skus: z.array(SkuEntrySchema).min(1, "กรุณา Upload SKU number อย่างน้อย 1 รายการ"),
    excludeSlaRemark: OptionalExcludeSlaRemarkSchema,
    excludeSlaNote: OptionalExcludeSlaNoteSchema,
    note: z.string().max(1000).default(""),
  }),
  z.object({
    kind: z.literal("releaseSo"),
    soNumber: z.string().trim().max(80).optional().default(""),
    soReleasedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "กรุณาระบุวันที่ปล่อยตู้").optional(),
    linkUrl: z.string().trim().optional().default(""),
    uploadedFiles: z.array(UploadedFileMetaSchema).default([]),
    note: z.string().max(1000).default(""),
  }),
  z.object({
    kind: z.literal("updateReleaseSo"),
    soNumber: z.string().trim().max(80).optional().default(""),
    soReleasedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "กรุณาระบุวันที่ปล่อยตู้"),
    note: z.string().max(1000).default(""),
  }),
  UpdateExcludeSlaActionObjectSchema,
  z.object({ kind: z.literal("grSync") }),
  z.object({
    kind: z.literal("cancel"),
    reason: z.string().trim().min(1),
    note: z.string().max(1000).default(""),
  }),
]).superRefine((val, ctx) => {
  if (val.kind === "factory" || val.kind === "updateExcludeSla") {
    refineExcludeSlaFields(val, ctx);
  }
});

export const SessionSwitchSchema = z.object({
  role: z.enum(TRACKER_ROLE_VALUES),
  userDisplayName: z.string().trim().optional(),
  userEmail: z.string().trim().email().optional(),
});

export const DraftSaveSchema = z.object({
  key: z.string().trim().min(1).max(160),
  values: z.record(z.string(), z.union([z.string(), z.boolean()])),
  fileNames: z.array(z.string()).default([]),
});

export const HolidaysSaveSchema = z.object({
  dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  resetDefault: z.boolean().optional(),
});

export const ReviewSaveSchema = z.object({
  key: z.string().trim().min(1).max(120),
  status: z.string().max(60),
  note: z.string().max(500),
});

export const NotifModeUpdateSchema = z.object({
  eventKey: z.string().trim().min(1),
  mode: z.enum(["ทันที", "สรุปรายวัน", "ปิด"]),
});
