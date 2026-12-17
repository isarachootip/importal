import { OTHER_SUPPLIER, PACKAGES, PATTERNS, sdeptLabel } from "./aw-constants";
import type { DraftEditLogEntry, SubDraftEntry } from "./job-types";
import { briefLabelTh } from "./sla-engine";
import { fmtThaiDate } from "./working-days";

type DraftValuesMap = Record<string, string | boolean>;

function strVal(raw: DraftValuesMap, key: string): string {
  const val = raw[key];
  return typeof val === "string" ? val.trim() : "";
}

export function parseSubDraftsFromValues(raw: DraftValuesMap): SubDraftEntry[] {
  const parsedSubCount = Number(raw.subDraftCount);
  if (Number.isInteger(parsedSubCount) && parsedSubCount > 0) {
    return Array.from({ length: parsedSubCount }, (_, idx) => ({
      label: strVal(raw, `subDraft|${idx}|label`),
      url: strVal(raw, `subDraft|${idx}|url`),
      note: strVal(raw, `subDraft|${idx}|note`),
    }));
  }

  const parsedFolderCount = Number(raw.folderCount);
  if (Number.isInteger(parsedFolderCount) && parsedFolderCount > 0) {
    return Array.from({ length: parsedFolderCount }, (_, idx) => ({
      label: `ร่างย่อย ${idx + 1}`,
      url: strVal(raw, `folder|${idx}`),
      note: "",
    }));
  }

  if (typeof raw.folder === "string") {
    return [{ label: "ร่างย่อย 1", url: raw.folder.trim(), note: "" }];
  }

  return [{ label: "", url: "", note: "" }];
}

function resolveSupplier(raw: DraftValuesMap): string {
  const sel = strVal(raw, "supplierSelect");
  return sel === OTHER_SUPPLIER ? strVal(raw, "supplierOther") : sel;
}

function resolveSdepts(raw: DraftValuesMap): string {
  const codes = [strVal(raw, "sd1"), strVal(raw, "sd2"), strVal(raw, "sd3")]
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0);
  return codes.length > 0 ? codes.map((c) => sdeptLabel(c)).join(" / ") : "–";
}

function resolvePackages(raw: DraftValuesMap): string {
  const list = PACKAGES.filter((pkg) => raw[`pkg|${pkg}`] === true);
  return list.length > 0 ? list.join(", ") : "–";
}

function formatSubDraftSummary(items: readonly SubDraftEntry[]): string {
  const filled = items.filter((x) => x.label || x.url || x.note);
  if (filled.length === 0) return "–";
  return filled
    .map((item, idx) => {
      const name = item.label || `ร่างย่อย ${idx + 1}`;
      const details = [item.url || "ยังไม่ระบุลิงก์", item.note ? `(${item.note})` : ""]
        .filter(Boolean)
        .join(" ");
      return `${name}: ${details}`;
    })
    .join(" | ");
}

function formatPattern(val: string): string {
  const id = Number(val);
  return PATTERNS.find((p) => p.id === id)?.name ?? (val || "–");
}

function formatDate(val: string): string {
  return val ? fmtThaiDate(val) : "–";
}

function formatBrief(val: string): string {
  return val === "Y" || val === "N" ? briefLabelTh(val) : "–";
}

export function diffCreateDraftValues(prev: DraftValuesMap, next: DraftValuesMap): string[] {
  const pairs: Array<[string, string, string]> = [
    ["PI Number", strVal(prev, "pi") || "–", strVal(next, "pi") || "–"],
    ["PI approval date", formatDate(strVal(prev, "piDate")), formatDate(strVal(next, "piDate"))],
    ["BU", strVal(prev, "bu") || "–", strVal(next, "bu") || "–"],
    ["Supplier", resolveSupplier(prev) || "–", resolveSupplier(next) || "–"],
    ["House Brand", strVal(prev, "brand") || "–", strVal(next, "brand") || "–"],
    ["No. of items", strVal(prev, "items") || "–", strVal(next, "items") || "–"],
    ["Sdept", resolveSdepts(prev), resolveSdepts(next)],
    ["Type of Pattern", formatPattern(strVal(prev, "pattern")), formatPattern(strVal(next, "pattern"))],
    ["License", strVal(prev, "license") || "–", strVal(next, "license") || "–"],
    ["Designer", strVal(prev, "designer") || "–", strVal(next, "designer") || "–"],
    ["ประชุม Brief", formatBrief(strVal(prev, "brief")), formatBrief(strVal(next, "brief"))],
    ["Package Design", resolvePackages(prev), resolvePackages(next)],
    [
      "ร่างย่อย",
      formatSubDraftSummary(parseSubDraftsFromValues(prev)),
      formatSubDraftSummary(parseSubDraftsFromValues(next)),
    ],
  ];

  const changes: string[] = [];
  for (const [label, before, after] of pairs) {
    if (before !== after) {
      changes.push(`${label}: ${before} → ${after}`);
    }
  }
  return changes;
}

export function parseDraftEditLogs(raw: unknown): DraftEditLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const logs: DraftEditLogEntry[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Record<string, unknown>;
    if (
      typeof rec.d !== "string" ||
      typeof rec.t !== "string" ||
      typeof rec.by !== "string" ||
      typeof rec.user !== "string" ||
      !Array.isArray(rec.ch)
    ) {
      continue;
    }
    const changes = rec.ch.filter((c): c is string => typeof c === "string" && c.trim().length > 0);
    if (changes.length === 0) continue;
    logs.push({
      d: rec.d,
      t: rec.t,
      by: rec.by,
      user: rec.user,
      email: typeof rec.email === "string" ? rec.email : "",
      ch: changes,
    });
  }
  return logs;
}
