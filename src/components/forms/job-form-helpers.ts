import {
  BRANDS,
  BU_LIST,
  DESIGNER_NAMES,
  LICENSE_LIST,
  OTHER_SUPPLIER,
  PACKAGES,
  SUPPLIERS,
} from "@/lib/domain/aw-constants";
import { resolveFolderLinks, validateFolderLinks } from "@/lib/domain/folder-links";
import type { JobRecord } from "@/lib/domain/job-types";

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
  folders: string[];
}

export function buildInitialFormValues(today: string, job?: JobRecord): JobFormValues {
  if (!job) {
    return {
      jobNo: "",
      pi: "",
      piDate: today,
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
      folders: [""],
    };
  }
  const isKnownSup = (SUPPLIERS as readonly string[]).includes(job.supplier);
  const existingFolders = resolveFolderLinks(job.folder, job.folders);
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
    folders: existingFolders.length > 0 ? existingFolders : [""],
  };
}

export function serializeFormDraft(v: JobFormValues): Record<string, string | boolean> {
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
    folder: v.folders[0] ?? "",
    folderCount: String(v.folders.length),
  };
  v.folders.forEach((url, idx) => {
    out[`folder|${idx}`] = url;
  });
  PACKAGES.forEach((pkg) => {
    out[`pkg|${pkg}`] = v.packages.includes(pkg);
  });
  return out;
}

export function deserializeFormDraft(raw: Record<string, string | boolean>, fallback: JobFormValues): JobFormValues {
  const pkgs = PACKAGES.filter((pkg) => raw[`pkg|${pkg}`] === true);
  const parsedCount = Number(raw.folderCount);
  let folders: string[];
  if (Number.isInteger(parsedCount) && parsedCount > 0) {
    folders = Array.from({ length: parsedCount }, (_, idx) => {
      const val = raw[`folder|${idx}`];
      return typeof val === "string" ? val : "";
    });
  } else if (typeof raw.folder === "string") {
    folders = [raw.folder];
  } else {
    folders = fallback.folders;
  }
  return {
    jobNo: fallback.jobNo,
    pi: typeof raw.pi === "string" ? raw.pi : fallback.pi,
    piDate: typeof raw.piDate === "string" ? raw.piDate : fallback.piDate,
    bu: typeof raw.bu === "string" ? raw.bu : fallback.bu,
    supplierSelect: typeof raw.supplierSelect === "string" ? raw.supplierSelect : fallback.supplierSelect,
    supplierOther: typeof raw.supplierOther === "string" ? raw.supplierOther : fallback.supplierOther,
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
    folders: folders.length > 0 ? folders : [""],
  };
}

export function validateAndBuildApiPayload(v: JobFormValues) {
  const pi = v.pi.trim();
  if (!pi) return { err: "กรุณาระบุเลขที่ PI (จาก Supplier)" };
  if (pi.length > 80) return { err: "เลขที่ PI ยาวเกิน 80 ตัวอักษร" };
  if (!v.piDate) return { err: "กรุณาระบุ PI approval date" };
  if (!v.sd1) return { err: "กรุณาเลือก Sdept & Sdept Name 1" };
  const sdepts = [v.sd1, v.sd2, v.sd3].filter(Boolean).map(Number);
  if (new Set(sdepts).size !== sdepts.length) return { err: "เลือก Sdept ซ้ำกัน" };
  const supplier = v.supplierSelect === OTHER_SUPPLIER ? v.supplierOther.trim() : v.supplierSelect;
  if (!supplier) return { err: "กรุณาระบุชื่อ Supplier" };
  if (v.brief !== "Y" && v.brief !== "N") return { err: "กรุณาเลือกว่าต้องประชุม Brief กับ Designer หรือไม่ (Y/N)" };
  const folderCheck = validateFolderLinks(v.folders);
  if ("err" in folderCheck) return { err: folderCheck.err };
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
      folder: folderCheck.folders[0]!,
      folders: folderCheck.folders,
    },
  };
}
