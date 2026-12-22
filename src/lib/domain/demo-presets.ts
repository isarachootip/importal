import type { SubStatus } from "./aw-constants";
import type { HistoryMark } from "./job-types";

export type DemoStepKey =
  | "photo"
  | "photoDone"
  | "incomplete"
  | "resubmitInfo"
  | "confirmInfo"
  | "draft1"
  | "importPass"
  | "importFail"
  | "mdsgFail"
  | "draft2"
  | "mdsgConfirm"
  | "presentAw"
  | "evpFail"
  | "evpResend"
  | "evpApprove"
  | "submitFinal"
  | "sendFactory"
  | "releaseSo"
  | "goodsReceived"
  | "cancel";

export interface DemoStepDef {
  sub: SubStatus;
  by: string;
  act: string;
  note?: string;
  mark?: HistoryMark;
}

export const DEMO_STEP_PRESETS: Record<DemoStepKey, DemoStepDef> = {
  photo: { sub: "Photo Shoot", by: "designer", act: "ไม่มีรูปสินค้าจากโรงงาน → ส่งถ่ายรูป" },
  photoDone: { sub: "Info Checking", by: "photographer", act: "อัปโหลดรูปสินค้าแล้ว" },
  incomplete: { sub: "Info Incomplete", by: "designer", act: "ข้อมูลไม่ครบ ส่งกลับ Import", note: "ขาด: Shipping Mark, Packaging Size & Dimension" },
  resubmitInfo: { sub: "Info Checking", by: "import", act: "ส่งข้อมูลเพิ่มเติมแล้ว" },
  confirmInfo: { sub: "Drafting", by: "designer", act: "Confirm Info Complete", mark: "info" },
  draft1: { sub: "Import Review", by: "designer", act: "ส่ง Draft รอบ 1" },
  importPass: { sub: "MDSG Review", by: "import", act: "Import: Pass → ส่งให้ MDSG ตรวจ" },
  importFail: { sub: "MDSG Review", by: "import", act: "Import: Fail → ส่งให้ MDSG ตรวจ", note: "แก้สี / ฟอนต์ / โลโก้ · ขอปรับโลโก้ให้ใหญ่ขึ้น" },
  mdsgFail: { sub: "Revising", by: "mdsg", act: "สรุปผลตรวจ รอบ 1: Import Fail · MDSG Pass → ส่งกลับแก้ไข", note: "Import: แก้สี / ฟอนต์ / โลโก้ | MDSG: Pass", mark: "fail" },
  draft2: { sub: "Import Review", by: "designer", act: "ส่ง Draft รอบ 2" },
  mdsgConfirm: { sub: "Present AW", by: "mdsg", act: "สรุปผลตรวจ: Import Pass · MDSG Pass → Confirm AW", mark: "confirm" },
  presentAw: { sub: "EVP Review", by: "designer", act: "Present AW ให้ EVP" },
  evpFail: { sub: "EVP Revising", by: "evp", act: "EVP ไม่อนุมัติ · ให้แก้ไข", note: "ข้อความบนบรรจุภัณฑ์ไม่ถูกต้อง · ปรับจุดขายหน้ากล่อง", mark: "fail" },
  evpResend: { sub: "EVP Review", by: "designer", act: "ส่ง AW แก้ไขให้ EVP" },
  evpApprove: { sub: "Final AW", by: "evp", act: "EVP อนุมัติ AW" },
  submitFinal: { sub: "Send to Factory", by: "designer", act: "Submit Final AW (.ai / .pdf)", mark: "final" },
  sendFactory: { sub: "In Production", by: "import", act: "ส่ง Final AW ให้โรงงาน · Leadtime 45 วัน · Upload SKU number แล้ว" },
  releaseSo: { sub: "Release SO", by: "import", act: "Release SO (ปล่อยตู้) · SO-2026-0412", mark: "releaseSo" },
  goodsReceived: { sub: "Goods Received", by: "system", act: "Auto Sync PO · Goods received date", mark: "gr" },
  cancel: { sub: "Cancelled", by: "import", act: "ยกเลิกงาน", note: "ยกเลิก PI" },
};

export interface SampleJobSpec {
  targetSub: SubStatus;
  bu: string;
  supplier: string;
  brand: string;
  pattern: number;
  sdepts: number[];
  items: number;
  license: string;
  packages: string[];
  importer: string;
  designer: string;
  brief: "Y" | "N";
  leadPiDays: number;
  ageDays: number;
  steps: Array<[DemoStepKey, number]>;
  leadtime?: number;
  poNumber?: string;
  soNumber?: string;
  excludeSlaRemark?: string;
  excludeSlaNote?: string;
}

export const SAMPLE_JOB_SPECS: readonly SampleJobSpec[] = [
  {
    targetSub: "Info Checking",
    bu: "TWD", supplier: "Supplier A (CN)", brand: "Kassa", pattern: 3, sdepts: [102],
    items: 12, license: "ไม่มี", packages: ["Color Box", "Sticker"],
    importer: "คุณหมู", designer: "คุณพีท", brief: "Y", leadPiDays: 3, ageDays: 1,
    steps: [],
  },
  {
    targetSub: "Photo Shoot",
    bu: "TWD", supplier: "Supplier B (CN)", brand: "Luzio", pattern: 5, sdepts: [201],
    items: 18, license: "TISI (มอก.)", packages: ["Color Box", "คู่มือ"],
    importer: "คุณแพรว", designer: "คุณอ้อม", brief: "Y", leadPiDays: 4, ageDays: 3,
    steps: [["photo", 2]],
  },
  {
    targetSub: "Info Incomplete",
    bu: "TWD", supplier: "Supplier C (VN)", brand: "Gianttech", pattern: 3, sdepts: [104],
    items: 10, license: "ไม่มี", packages: ["Blister Card"],
    importer: "คุณปุ้มปุ้ย", designer: "คุณพีท", brief: "N", leadPiDays: 3, ageDays: 2,
    steps: [["incomplete", 2]],
  },
  {
    targetSub: "Drafting",
    bu: "PWB", supplier: "Supplier A (CN)", brand: "Mamaru", pattern: 4, sdepts: [409],
    items: 8, license: "TISI (มอก.)", packages: ["Color Box", "คู่มือ"],
    importer: "คุณบีม", designer: "คุณเบนซ์", brief: "Y", leadPiDays: 3, ageDays: 4,
    steps: [["confirmInfo", 2]],
  },
  {
    targetSub: "Import Review",
    bu: "TWD", supplier: "Supplier E (CN)", brand: "Kassa Home", pattern: 3, sdepts: [401],
    items: 14, license: "ไม่มี", packages: ["Brown Box", "Sticker"],
    importer: "คุณปุ้มปุ้ย", designer: "คุณพีท", brief: "N", leadPiDays: 4, ageDays: 2,
    steps: [["confirmInfo", 2], ["draft1", 7]],
  },
  {
    targetSub: "MDSG Review",
    bu: "Go Wholesales", supplier: "Supplier F (TW)", brand: "Fugo", pattern: 2, sdepts: [407],
    items: 16, license: "อย.", packages: ["Color Box", "Color Card"],
    importer: "คุณกิ่ง", designer: "คุณปิงปอง", brief: "N", leadPiDays: 2, ageDays: 1,
    steps: [["confirmInfo", 2], ["draft1", 6], ["importPass", 1]],
  },
  {
    targetSub: "Revising",
    bu: "TWD", supplier: "Supplier B (CN)", brand: "Workon", pattern: 3, sdepts: [106],
    items: 20, license: "ไม่มี", packages: ["Color Card", "Sticker"],
    importer: "คุณนิด", designer: "คุณอ้อม", brief: "Y", leadPiDays: 4, ageDays: 2,
    steps: [["confirmInfo", 2], ["draft1", 7], ["importFail", 1], ["mdsgFail", 1]],
  },
  {
    targetSub: "Present AW",
    bu: "TWD", supplier: "Supplier D (IN)", brand: "Calina", pattern: 4, sdepts: [301],
    items: 9, license: "ไม่มี", packages: ["Color Box"],
    importer: "คุณแคร์", designer: "คุณพีท", brief: "Y", leadPiDays: 3, ageDays: 1,
    steps: [["confirmInfo", 2], ["draft1", 7], ["importPass", 1], ["mdsgConfirm", 1]],
  },
  {
    targetSub: "EVP Review",
    bu: "TWD", supplier: "Supplier A (CN)", brand: "Fonte", pattern: 5, sdepts: [401, 106],
    items: 24, license: "ไม่มี", packages: ["Color Box", "คู่มือ"],
    importer: "คุณเฟิร์น", designer: "คุณเบนซ์", brief: "Y", leadPiDays: 5, ageDays: 1,
    steps: [["photo", 2], ["photoDone", 5], ["confirmInfo", 2], ["draft1", 8], ["importPass", 1], ["mdsgConfirm", 1], ["presentAw", 1]],
  },
  {
    targetSub: "EVP Revising",
    bu: "OFM", supplier: "Supplier C (VN)", brand: "Karten", pattern: 4, sdepts: [905],
    items: 15, license: "ไม่มี", packages: ["Color Box", "Sticker"],
    importer: "คุณออย", designer: "คุณปิงปอง", brief: "N", leadPiDays: 3, ageDays: 1,
    steps: [["confirmInfo", 2], ["draft1", 7], ["importPass", 1], ["mdsgConfirm", 1], ["presentAw", 1], ["evpFail", 2]],
  },
  {
    targetSub: "Final AW",
    bu: "TWD", supplier: "Supplier E (CN)", brand: "Verezzo", pattern: 2, sdepts: [306],
    items: 11, license: "ไม่มี", packages: ["Brown Box"],
    importer: "คุณเอิง", designer: "คุณพีท", brief: "N", leadPiDays: 2, ageDays: 1,
    steps: [["incomplete", 2], ["resubmitInfo", 2], ["confirmInfo", 2], ["draft1", 6], ["importPass", 1], ["mdsgConfirm", 1], ["presentAw", 1], ["evpApprove", 1]],
  },
  {
    targetSub: "Send to Factory",
    bu: "TWD", supplier: "Supplier B (CN)", brand: "Giant Kingkong", pattern: 3, sdepts: [202],
    items: 22, license: "ไม่มี", packages: ["Color Card", "Blister Card"],
    importer: "คุณหมู", designer: "คุณอ้อม", brief: "Y", leadPiDays: 4, ageDays: 1,
    steps: [["confirmInfo", 2], ["draft1", 7], ["importFail", 1], ["mdsgFail", 1], ["draft2", 3], ["importPass", 1], ["mdsgConfirm", 1], ["presentAw", 1], ["evpApprove", 1], ["submitFinal", 1]],
  },
  {
    targetSub: "In Production",
    bu: "PWB", supplier: "Supplier F (TW)", brand: "Smart", pattern: 5, sdepts: [411],
    items: 10, license: "TISI (มอก.)", packages: ["Color Box", "คู่มือ"],
    importer: "คุณหมู", designer: "คุณเบนซ์", brief: "Y", leadPiDays: 5, ageDays: 18,
    leadtime: 65, poNumber: "PO-2026-0812", excludeSlaRemark: "สินค้าพิเศษ Leadtime เกิน 55 วัน",
    steps: [["confirmInfo", 2], ["draft1", 8], ["importPass", 1], ["mdsgConfirm", 1], ["presentAw", 1], ["evpApprove", 1], ["submitFinal", 1], ["sendFactory", 1]],
  },
  {
    targetSub: "Release SO",
    bu: "TWD", supplier: "Supplier A (CN)", brand: "Kassa Hotel", pattern: 4, sdepts: [401],
    items: 12, license: "ไม่มี", packages: ["Color Box", "Sticker"],
    importer: "คุณหมู", designer: "คุณพีท", brief: "N", leadPiDays: 3, ageDays: 6,
    leadtime: 45, poNumber: "PO-2026-0719", soNumber: "SO-2026-0412", excludeSlaRemark: "มอก.ไม่ผ่าน",
    steps: [["confirmInfo", 2], ["draft1", 7], ["importPass", 1], ["mdsgConfirm", 1], ["presentAw", 1], ["evpApprove", 1], ["submitFinal", 1], ["sendFactory", 1], ["releaseSo", 38]],
  },
  {
    targetSub: "Goods Received",
    bu: "TWD", supplier: "Supplier A (CN)", brand: "Kassa", pattern: 2, sdepts: [102],
    items: 8, license: "ไม่มี", packages: ["Color Box", "Sticker"],
    importer: "คุณหมู", designer: "คุณพีท", brief: "N", leadPiDays: 2, ageDays: 5,
    leadtime: 45, poNumber: "PO-2026-0601", soNumber: "SO-2026-0305", excludeSlaRemark: "QC ไม่ผ่าน",
    steps: [["confirmInfo", 2], ["draft1", 6], ["importPass", 1], ["mdsgConfirm", 1], ["presentAw", 1], ["evpFail", 1], ["evpResend", 1], ["evpApprove", 1], ["submitFinal", 1], ["sendFactory", 1], ["releaseSo", 42], ["goodsReceived", 18]],
  },
  {
    targetSub: "Cancelled",
    bu: "Go Wholesales", supplier: "Supplier D (IN)", brand: "Cuna", pattern: 3, sdepts: [405],
    items: 6, license: "อย.", packages: ["Sticker"],
    importer: "คุณตาล", designer: "คุณปิงปอง", brief: "N", leadPiDays: 3, ageDays: 4,
    steps: [["confirmInfo", 2], ["cancel", 3]],
  },
];
