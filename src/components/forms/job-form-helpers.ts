import {
  BRANDS,
  BU_LIST,
  DESIGNER_NAMES,
  LICENSE_LIST,
  OTHER_SUPPLIER,
  PACKAGES,
  SUPPLIERS,
} from "@/lib/domain/aw-constants";
import { parseSubDraftsFromValues } from "@/lib/domain/draft-diff";
import { resolveSubDrafts, validateSubDrafts } from "@/lib/domain/folder-links";
import type { JobRecord, SubDraftEntry } from "@/lib/domain/job-types";

export interface JobFormValues {
  jobNo: string;
  pi: string;
  piDate: string;
  bu: string;
  supplierSelect: string;
  supplierOther: string;
  brand: string;
  items: number;
  sd1: string;
  sd2: string;
  sd3: string;
  pattern: number;
  license: string;
  designer: string;
  brief: "" | "Y" | "N";
  packages: string[];
  subDrafts: SubDraftEntry[];
}

export function buildInitialFormValues(_today: string, job?: JobRecord): JobFormValues {
  if (!job) {
    return {
      jobNo: "",
      pi: "",
      piDate: "",
      bu: BU_LIST[0],
      supplierSelect: SUPPLIERS[0],
      supplierOther: "",
      brand: BRANDS[0],
      items: 12,
      sd1: "",
      sd2: "",
      sd3: "",
      pattern: 3,
      license: LICENSE_LIST[0],
      designer: DESIGNER_NAMES[0] ?? "คุณพีท",
      brief: "",
      packages: [PACKAGES[0]],
      subDrafts: [{ label: "", url: "", note: "" }],
    };
  }
  const isKnownSup = (SUPPLIERS as readonly string[]).includes(job.supplier);
  const existingSubDrafts = resolveSubDrafts(job.folder, job.folders, job.subDrafts);
  return {
    jobNo: job.jobNo,
    pi: job.pi,
    piDate: job.piDate,
    bu: job.bu,
    supplierSelect: isKnownSup ? job.supplier : OTHER_SUPPLIER,
    supplierOther: isKnownSup ? "" : job.supplier,
    brand: job.brand,
    items: job.items,
    sd1: job.sdepts[0] ? String(job.sdepts[0]) : "",
    sd2: job.sdepts[1] ? String(job.sdepts[1]) : "",
    sd3: job.sdepts[2] ? String(job.sdepts[2]) : "",
    pattern: job.pattern,
    license: job.license,
    designer: job.designer,
    brief: job.brief,
    packages: [...job.packages],
    subDrafts: existingSubDrafts.length > 0 ? existingSubDrafts : [{ label: "", url: "", note: "" }],
  };
}

export function serializeFormDraft(v: JobFormValues): Record<string, string | boolean> {
  const rows = v.subDrafts.length > 0 ? v.subDrafts : [{ label: "", url: "", note: "" }];
  const out: Record<string, string | boolean> = {
    pi: v.pi,
    piDate: v.piDate,
    bu: v.bu,
    supplierSelect: v.supplierSelect,
    supplierOther: v.supplierOther,
    brand: v.brand,
    items: String(v.items),
    sd1: v.sd1,
    sd2: v.sd2,
    sd3: v.sd3,
    pattern: String(v.pattern),
    license: v.license,
    designer: v.designer,
    brief: v.brief,
    folder: rows[0]?.url ?? "",
    folderCount: String(rows.length),
    subDraftCount: String(rows.length),
  };
  rows.forEach((item, idx) => {
    out[`folder|${idx}`] = item.url;
    out[`subDraft|${idx}|label`] = item.label;
    out[`subDraft|${idx}|url`] = item.url;
    out[`subDraft|${idx}|note`] = item.note;
  });
  PACKAGES.forEach((pkg) => {
    out[`pkg|${pkg}`] = v.packages.includes(pkg);
  });
  return out;
}

export function deserializeFormDraft(
  raw: Record<string, string | boolean>,
  fallback: JobFormValues
): JobFormValues {
  const pkgs = PACKAGES.filter((pkg) => raw[`pkg|${pkg}`] === true);
  const parsedSubDrafts = parseSubDraftsFromValues(raw);
  return {
    jobNo: fallback.jobNo,
    pi: typeof raw.pi === "string" ? raw.pi : fallback.pi,
    piDate: typeof raw.piDate === "string" ? raw.piDate : fallback.piDate,
    bu: typeof raw.bu === "string" ? raw.bu : fallback.bu,
    supplierSelect:
      typeof raw.supplierSelect === "string" ? raw.supplierSelect : fallback.supplierSelect,
    supplierOther:
      typeof raw.supplierOther === "string" ? raw.supplierOther : fallback.supplierOther,
    brand: typeof raw.brand === "string" ? raw.brand : fallback.brand,
    items: raw.items ? Math.max(1, Number(raw.items) || 1) : fallback.items,
    sd1: typeof raw.sd1 === "string" ? raw.sd1 : fallback.sd1,
    sd2: typeof raw.sd2 === "string" ? raw.sd2 : fallback.sd2,
    sd3: typeof raw.sd3 === "string" ? raw.sd3 : fallback.sd3,
    pattern: raw.pattern ? Number(raw.pattern) || 3 : fallback.pattern,
    license: typeof raw.license === "string" ? raw.license : fallback.license,
    designer: typeof raw.designer === "string" ? raw.designer : fallback.designer,
    brief: raw.brief === "Y" || raw.brief === "N" ? raw.brief : fallback.brief,
    packages: pkgs.length > 0 ? pkgs : fallback.packages,
    subDrafts: parsedSubDrafts.length > 0 ? parsedSubDrafts : [{ label: "", url: "", note: "" }],
  };
}

export function validateAndBuildApiPayload(v: JobFormValues) {
  const pi = v.pi.trim();
  if (!pi) return { err: "กรุณาระบุเลขที่ PI (จาก Supplier) เพื่อยืนยันส่งงาน" };
  if (pi.length > 80) return { err: "เลขที่ PI ยาวเกิน 80 ตัวอักษร" };
  if (!v.piDate) return { err: "กรุณาระบุ PI approval date by EVP เพื่อยืนยันส่งงาน" };
  if (!v.sd1) return { err: "กรุณาเลือก Sdept & Sdept Name 1" };
  const sdepts = [v.sd1, v.sd2, v.sd3].filter(Boolean).map(Number);
  if (new Set(sdepts).size !== sdepts.length) return { err: "เลือก Sdept ซ้ำกัน" };
  const supplier =
    v.supplierSelect === OTHER_SUPPLIER ? v.supplierOther.trim() : v.supplierSelect;
  if (!supplier) return { err: "กรุณาระบุชื่อ Supplier" };
  if (v.brief !== "Y" && v.brief !== "N") {
    return { err: "กรุณาเลือกว่าต้องประชุม Brief กับ Designer หรือไม่ (Y/N)" };
  }
  const subCheck = validateSubDrafts(v.subDrafts);
  if ("err" in subCheck) return { err: subCheck.err };
  return {
    data: {
      pi,
      piDate: v.piDate,
      bu: v.bu,
      supplier,
      brand: v.brand,
      pattern: Number(v.pattern),
      sdepts,
      items: Math.max(1, Math.floor(Number(v.items) || 1)),
      license: v.license,
      designer: v.designer,
      brief: v.brief,
      packages: v.packages,
      folder: subCheck.folders[0]!,
      folders: subCheck.folders,
      subDrafts: subCheck.subDrafts,
    },
  };
}
