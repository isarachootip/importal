"use client";

import Link from "next/link";
import React, { useMemo, useState } from "react";
import { useTracker } from "@/components/context/tracker-context";
import { isDraftOwner, listAccessibleCreateDrafts } from "@/lib/domain/create-drafts";
import { formatDraftChipLabel, formatDraftChipTooltip } from "@/lib/domain/draft-display";

const INITIAL_VISIBLE_CHIPS = 12;

export function MyDraftsSection() {
  const { drafts, session, staff } = useTracker();
  const [expanded, setExpanded] = useState(false);

  const createDrafts = useMemo(
    () => listAccessibleCreateDrafts(drafts, session, staff),
    [drafts, session, staff]
  );

  if (createDrafts.length === 0) return null;

  const hasOverflow = createDrafts.length > INITIAL_VISIBLE_CHIPS;
  const visibleDrafts = expanded ? createDrafts : createDrafts.slice(0, INITIAL_VISIBLE_CHIPS);
  const hiddenCount = createDrafts.length - visibleDrafts.length;

  return (
    <div
      className="card"
      style={{
        padding: "14px 16px",
        marginBottom: 18,
        background: "#F5FBF5",
        borderColor: "#BFDCC2",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          marginBottom: 10,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: "#1E6B34" }}>
            📝 ร่างแจ้งงานที่ยังไม่ได้ยืนยัน PI ({createDrafts.length} รายการ)
          </span>
          <span className="hint">คลิกเลขที่งานเพื่อเปิดแก้ไข / ยืนยัน PI</span>
        </div>
        <Link href="/create" className="btn sm pri">
          + แจ้งงานใหม่
        </Link>
      </div>

      <div className="draft-chip-grid">
        {visibleDrafts.map((draft) => {
          const foreign = !isDraftOwner(draft, session);
          const label = formatDraftChipLabel(draft);
          const tooltip = formatDraftChipTooltip(draft, foreign);
          return (
            <Link
              key={draft.key}
              href={`/create?draft=${encodeURIComponent(draft.key)}`}
              className="draft-no-chip"
              title={tooltip}
            >
              {label}
            </Link>
          );
        })}

        {hasOverflow && (
          <button
            type="button"
            className="draft-no-chip-toggle"
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? "ย่อรายการ" : `ดูทั้งหมด (+${hiddenCount})`}
          </button>
        )}
      </div>
    </div>
  );
}
