"use client";

import React, { useMemo } from "react";
import {
  isDraftOwner,
  summarizeCreateDraft,
  type DraftAccessActor,
} from "@/lib/domain/create-drafts";
import type { DraftData } from "@/lib/domain/job-types";

interface DraftSearchBarProps {
  allDrafts: DraftData[];
  filteredDrafts: DraftData[];
  activeDraftKey: string | null;
  actor: DraftAccessActor;
  query: string;
  ownerFilter: string;
  busy?: boolean;
  onQueryChange: (val: string) => void;
  onOwnerFilterChange: (val: string) => void;
  onSelect: (draftKey: string) => void;
  onCreateNew: () => void;
}

export function DraftSearchBar({
  allDrafts,
  filteredDrafts,
  activeDraftKey,
  actor,
  query,
  ownerFilter,
  busy = false,
  onQueryChange,
  onOwnerFilterChange,
  onSelect,
  onCreateNew,
}: DraftSearchBarProps) {
  const ownerOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of allDrafts) {
      const email = (d.ownerEmail ?? "").trim().toLowerCase();
      if (!email) continue;
      if (!map.has(email)) {
        map.set(email, d.ownerName?.trim() || d.by);
      }
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], "th"));
  }, [allDrafts]);

  const showOwnerFilter = ownerOptions.length > 1;
  const hasFilter = Boolean(query.trim() || ownerFilter);

  return (
    <div className="card draft-search-bar" style={{ marginBottom: 16 }}>
      <div className="draft-search-row">
        <div className="draft-search-input-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="search"
            aria-label="สืบค้นฉบับร่าง"
            placeholder="สืบค้นฉบับร่างจาก Job No., แบรนด์, Supplier, Sdept, ชื่อร่างย่อย, PI..."
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </div>

        {showOwnerFilter && (
          <select
            aria-label="กรองตามเจ้าของร่าง"
            className="draft-owner-sel"
            value={ownerFilter}
            onChange={(e) => onOwnerFilterChange(e.target.value)}
          >
            <option value="">เจ้าของร่าง: ทั้งหมด ({allDrafts.length})</option>
            {ownerOptions.map(([email, name]) => (
              <option key={email} value={email}>
                {name}
              </option>
            ))}
          </select>
        )}

        {hasFilter && (
          <button
            type="button"
            className="btn sm"
            onClick={() => {
              onQueryChange("");
              onOwnerFilterChange("");
            }}
          >
            ล้างตัวกรอง
          </button>
        )}

        <button type="button" className="btn sm pri" disabled={busy} onClick={onCreateNew}>
          + สร้างงานใหม่
        </button>
      </div>

      {hasFilter && (
        <div className="draft-search-results">
          {filteredDrafts.length === 0 ? (
            <div className="hint" style={{ padding: "4px 2px" }}>
              ไม่พบฉบับร่างที่ตรงกับเงื่อนไขการค้นหา
            </div>
          ) : (
            filteredDrafts.slice(0, 6).map((d) => {
              const s = summarizeCreateDraft(d);
              const isActive = d.key === activeDraftKey;
              const foreign = !isDraftOwner(d, actor);
              return (
                <button
                  key={d.key}
                  type="button"
                  className={`draft-search-chip${isActive ? " active" : ""}`}
                  disabled={busy}
                  onClick={() => onSelect(d.key)}
                >
                  <b>{s.title}</b>
                  <span className="hint">{s.subtitle}</span>
                  {s.subDrafts.length > 0 && (
                    <span className="chip ok" style={{ fontSize: 11, padding: "1px 6px" }}>
                      {s.subDrafts.length} ร่างย่อย
                    </span>
                  )}
                  {foreign && (
                    <span className="chip bad" style={{ fontSize: 11, padding: "1px 6px" }}>
                      ของ {s.ownerLabel}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
