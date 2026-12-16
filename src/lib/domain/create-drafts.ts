import type { TrackerSession } from "@/lib/auth/types";
import { OTHER_SUPPLIER } from "./aw-constants";
import type { TrackerRoleKey } from "./directory-import-design";
import type { DraftData } from "./job-types";

export const CREATE_DRAFT_PREFIX = "create:";

export type DraftAccessActor = Pick<TrackerSession, "role" | "userEmail" | "userDisplayName">;

export interface DraftOwnershipTarget {
  key: string;
  ownerEmail?: string | null;
  by: string;
}

export interface CreateDraftSummary {
  title: string;
  hasPi: boolean;
  brand: string;
  supplier: string;
  items: number;
  subtitle: string;
}

export function isCreateDraftKey(key: string): boolean {
  return key.startsWith(CREATE_DRAFT_PREFIX);
}

export function isCreateDraftAuthorizedRole(role: TrackerRoleKey): boolean {
  return role === "import" || role === "mgmt" || role === "admin";
}

export function createNewDraftKey(): string {
  const ts = Date.now().toString(36);
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `${CREATE_DRAFT_PREFIX}${ts}-${rand}`;
}

export function canAccessCreateDraft(
  draft: DraftOwnershipTarget,
  actor: DraftAccessActor
): boolean {
  if (!isCreateDraftKey(draft.key)) return true;
  if (actor.role === "admin") return true;
  if (!isCreateDraftAuthorizedRole(actor.role)) return false;

  const owner = draft.ownerEmail?.trim().toLowerCase();
  const actorEmail = actor.userEmail.trim().toLowerCase();
  if (owner) {
    return owner === actorEmail;
  }

  // Legacy single-slot draft fallback (created before ownerEmail column existed)
  return (
    draft.key === `${CREATE_DRAFT_PREFIX}${actor.role}` &&
    draft.by.trim() === actor.userDisplayName.trim()
  );
}

function draftSortKey(draft: DraftData): string {
  if (draft.updatedAt) return draft.updatedAt;
  return `${draft.d}T${draft.t || "00:00"}:00`;
}

export function listAccessibleCreateDrafts(
  drafts: Record<string, DraftData>,
  actor: DraftAccessActor
): DraftData[] {
  return Object.values(drafts)
    .filter((draft) => isCreateDraftKey(draft.key) && canAccessCreateDraft(draft, actor))
    .sort((a, b) => draftSortKey(b).localeCompare(draftSortKey(a)));
}

export function summarizeCreateDraft(draft: DraftData): CreateDraftSummary {
  const pi = typeof draft.v.pi === "string" ? draft.v.pi.trim() : "";
  const brand = typeof draft.v.brand === "string" ? draft.v.brand.trim() : "";
  const supplierSelect =
    typeof draft.v.supplierSelect === "string" ? draft.v.supplierSelect.trim() : "";
  const supplierOther =
    typeof draft.v.supplierOther === "string" ? draft.v.supplierOther.trim() : "";
  const supplier = supplierSelect === OTHER_SUPPLIER ? supplierOther : supplierSelect;
  const rawItems = typeof draft.v.items === "string" ? Number(draft.v.items) : 0;
  const items = Number.isFinite(rawItems) && rawItems > 0 ? Math.floor(rawItems) : 0;

  const parts: string[] = [];
  if (brand) parts.push(brand);
  if (supplier) parts.push(supplier);
  if (items > 0) parts.push(`${items} items`);

  return {
    title: pi || "ยังไม่ระบุ PI",
    hasPi: Boolean(pi),
    brand,
    supplier,
    items,
    subtitle: parts.join(" · ") || "ร่างใหม่",
  };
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
