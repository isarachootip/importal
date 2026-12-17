import type { TrackerSession } from "@/lib/auth/types";
import { OTHER_SUPPLIER, sdeptLabel } from "./aw-constants";
import type { TrackerRoleKey } from "./directory-import-design";
import { parseSubDraftsFromValues } from "./draft-diff";
import type { DraftData, SubDraftEntry } from "./job-types";
import { getOrgLevelRank } from "./team-access";

export const CREATE_DRAFT_PREFIX = "create:";

export type DraftAccessActor = Pick<TrackerSession, "role" | "userEmail" | "userDisplayName"> & {
  orgLevel?: string;
  teamName?: string | null;
};

export interface DraftAccessStaffEntry {
  email: string;
  role: string;
  orgLevel: string;
  teamName?: string | null;
  isActive?: boolean;
}

export interface DraftOwnershipTarget {
  key: string;
  ownerEmail?: string | null;
  by: string;
}

export interface CreateDraftSummary {
  jobNo: string;
  pi: string;
  title: string;
  hasPi: boolean;
  brand: string;
  supplier: string;
  items: number;
  ownerLabel: string;
  sdepts: number[];
  subDrafts: SubDraftEntry[];
  subtitle: string;
}

export function isCreateDraftKey(key: string): boolean { return key.startsWith(CREATE_DRAFT_PREFIX); }
export function isCreateDraftAuthorizedRole(role: TrackerRoleKey): boolean { return role === "import" || role === "mgmt" || role === "admin"; }

export function createNewDraftKey(): string {
  const ts = Date.now().toString(36);
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `${CREATE_DRAFT_PREFIX}${ts}-${rand}`;
}

export function isDraftOwner(
  draft: DraftOwnershipTarget,
  actor: Pick<DraftAccessActor, "userEmail" | "userDisplayName" | "role">
): boolean {
  const owner = draft.ownerEmail?.trim().toLowerCase();
  const actorEmail = actor.userEmail.trim().toLowerCase();
  if (owner) return owner === actorEmail;
  return (
    draft.key === `${CREATE_DRAFT_PREFIX}${actor.role}` &&
    draft.by.trim() === actor.userDisplayName.trim()
  );
}

export function canAccessCreateDraft(
  draft: DraftOwnershipTarget,
  actor: DraftAccessActor,
  staffList: readonly DraftAccessStaffEntry[] = []
): boolean {
  if (!isCreateDraftKey(draft.key)) return true;
  if (actor.role === "admin" || actor.role === "mgmt") return true;
  if (!isCreateDraftAuthorizedRole(actor.role)) return false;

  if (isDraftOwner(draft, actor)) return true;

  // Same-team Import supervisor rule (SR_MGR > DIV > DM)
  const ownerEmail = draft.ownerEmail?.trim().toLowerCase();
  if (actor.role === "import" && ownerEmail && actor.teamName && actor.orgLevel) {
    const ownerProfile = staffList.find(
      (u) => u.isActive !== false && u.email.trim().toLowerCase() === ownerEmail
    );
    if (
      ownerProfile &&
      ownerProfile.role.toLowerCase() === "import" &&
      ownerProfile.teamName === actor.teamName &&
      getOrgLevelRank(actor.orgLevel) > getOrgLevelRank(ownerProfile.orgLevel)
    ) {
      return true;
    }
  }

  return false;
}

function draftSortKey(draft: DraftData): string {
  if (draft.updatedAt) return draft.updatedAt;
  return `${draft.d}T${draft.t || "00:00"}:00`;
}

export function listAccessibleCreateDrafts(
  drafts: Record<string, DraftData>,
  actor: DraftAccessActor,
  staffList: readonly DraftAccessStaffEntry[] = []
): DraftData[] {
  return Object.values(drafts)
    .filter((draft) => isCreateDraftKey(draft.key) && canAccessCreateDraft(draft, actor, staffList))
    .sort((a, b) => draftSortKey(b).localeCompare(draftSortKey(a)));
}

export function summarizeCreateDraft(draft: DraftData): CreateDraftSummary {
  const jobNo = draft.jobNo?.trim() ?? "";
  const pi = typeof draft.v.pi === "string" ? draft.v.pi.trim() : "";
  const brand = typeof draft.v.brand === "string" ? draft.v.brand.trim() : "";
  const supplierSelect =
    typeof draft.v.supplierSelect === "string" ? draft.v.supplierSelect.trim() : "";
  const supplierOther =
    typeof draft.v.supplierOther === "string" ? draft.v.supplierOther.trim() : "";
  const supplier = supplierSelect === OTHER_SUPPLIER ? supplierOther : supplierSelect;
  const rawItems = typeof draft.v.items === "string" ? Number(draft.v.items) : 0;
  const items = Number.isFinite(rawItems) && rawItems > 0 ? Math.floor(rawItems) : 0;
  const sdepts = [draft.v.sd1, draft.v.sd2, draft.v.sd3]
    .map((x) => (typeof x === "string" ? Number(x) : 0))
    .filter((n) => Number.isFinite(n) && n > 0);
  const subDrafts = parseSubDraftsFromValues(draft.v).filter(
    (s) => s.label.length > 0 || s.url.length > 0 || s.note.length > 0
  );

  const parts: string[] = [];
  if (brand) parts.push(brand);
  if (supplier) parts.push(supplier);
  if (items > 0) parts.push(`${items} items`);

  return {
    jobNo,
    pi,
    title: jobNo || pi || "ยังไม่ระบุ PI",
    hasPi: Boolean(pi),
    brand,
    supplier,
    items,
    ownerLabel: draft.ownerName?.trim() || draft.by,
    sdepts,
    subDrafts,
    subtitle: parts.join(" · ") || "ร่างใหม่",
  };
}

export function matchesDraftSearch(
  draft: DraftData,
  query: string,
  ownerEmailFilter = ""
): boolean {
  const normOwnerFilter = ownerEmailFilter.trim().toLowerCase();
  if (normOwnerFilter) {
    const draftOwner = (draft.ownerEmail ?? "").trim().toLowerCase();
    if (draftOwner !== normOwnerFilter) return false;
  }

  const q = query.trim().toLowerCase();
  if (!q) return true;

  const summary = summarizeCreateDraft(draft);
  const designer = typeof draft.v.designer === "string" ? draft.v.designer : "";
  const haystack = [
    summary.jobNo,
    summary.pi,
    summary.brand,
    summary.supplier,
    summary.ownerLabel,
    draft.ownerEmail ?? "",
    draft.by,
    designer,
    ...summary.sdepts.map((c) => `${c} ${sdeptLabel(c)}`),
    ...summary.subDrafts.flatMap((s) => [s.label, s.url, s.note]),
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(q);
}

export function areSerializedDraftsEqual(
  a: Record<string, string | boolean>,
  b: Record<string, string | boolean>
): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}
