"use client";

import Link from "next/link";
import React, { useMemo } from "react";
import { useTracker } from "@/components/context/tracker-context";
import { listAccessibleCreateDrafts, summarizeCreateDraft } from "@/lib/domain/create-drafts";
import { fmtThaiDate } from "@/lib/domain/working-days";

export function MyDraftsSection() {
  const { drafts, session } = useTracker();
  const createDrafts = useMemo(
    () => listAccessibleCreateDrafts(drafts, session),
    [drafts, session]
  );

  if (createDrafts.length === 0) return null;

  return (
    <div className="card" style={{ marginBottom: 18, background: "#F5FBF5", borderColor: "#BFDCC2" }}>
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
        <div style={{ fontSize: 14, fontWeight: 700, color: "#1E6B34" }}>
          📝 ร่างแจ้งงานที่ยังไม่ได้ส่ง ({createDrafts.length} รายการ)
        </div>
        <Link href="/create" className="btn sm pri">
          + แจ้งงานใหม่
        </Link>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {createDrafts.map((draft) => {
          const summary = summarizeCreateDraft(draft);
          return (
            <div
              key={draft.key}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                padding: "8px 12px",
                borderRadius: 8,
                background: "#fff",
                border: "1px solid #D3E7D5",
              }}
            >
              <div>
                <div style={{ fontSize: 13 }}>
                  <b>{summary.title}</b> · <span className="hint">{summary.subtitle}</span>
                </div>
                <div className="hint" style={{ fontSize: 12, marginTop: 2 }}>
                  บันทึกไว้ {fmtThaiDate(draft.d)} {draft.t} น.
                  {session.role === "admin" ? ` · โดย ${draft.by}` : ""}
                </div>
              </div>
              <Link
                href={`/create?draft=${encodeURIComponent(draft.key)}`}
                className="btn sm pri"
              >
                กรอกต่อ
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
