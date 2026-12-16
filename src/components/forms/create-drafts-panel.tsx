"use client";

import React from "react";
import { summarizeCreateDraft } from "@/lib/domain/create-drafts";
import type { DraftData } from "@/lib/domain/job-types";
import { fmtThaiDate } from "@/lib/domain/working-days";

interface CreateDraftsPanelProps {
  drafts: DraftData[];
  activeDraftKey: string | null;
  showOwner: boolean;
  busy?: boolean;
  onSelect: (draftKey: string) => void;
  onCreateNew: () => void;
  onDelete: (draftKey: string) => void;
}

export function CreateDraftsPanel({
  drafts,
  activeDraftKey,
  showOwner,
  busy = false,
  onSelect,
  onCreateNew,
  onDelete,
}: CreateDraftsPanelProps) {
  return (
    <div className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          marginBottom: 10,
          flexWrap: "wrap",
        }}
      >
        <h2 style={{ margin: 0, fontSize: 15 }}>
          📝 แบบร่างที่บันทึกไว้ ({drafts.length})
        </h2>
        <button
          type="button"
          className="btn sm pri"
          disabled={busy}
          onClick={onCreateNew}
        >
          + สร้างงานใหม่
        </button>
      </div>

      {drafts.length === 0 ? (
        <div className="hint" style={{ fontSize: 13 }}>
          ยังไม่มีแบบร่างที่บันทึกไว้ · กรอกข้อมูลแล้วกด <b>บันทึกร่าง</b> เพื่อเก็บไว้ทำต่อภายหลังได้หลายรายการ
        </div>
      ) : (
        <div className="draft-list">
          {drafts.map((draft) => {
            const summary = summarizeCreateDraft(draft);
            const isActive = draft.key === activeDraftKey;
            return (
              <div
                key={draft.key}
                className={`draft-item${isActive ? " active" : ""}`}
              >
                <button
                  type="button"
                  className="draft-item-main"
                  disabled={busy}
                  onClick={() => onSelect(draft.key)}
                  title="คลิกเพื่อเปิดร่างนี้มากรอกต่อ"
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <b style={{ fontSize: 13, color: summary.hasPi ? "var(--ink)" : "var(--mut)" }}>
                      {summary.title}
                    </b>
                    {isActive && (
                      <span
                        className="chip"
                        style={{ background: "#EEF6EE", color: "#1E7B34", fontSize: 11, padding: "1px 6px" }}
                      >
                        กำลังแก้ไข
                      </span>
                    )}
                  </div>
                  <div className="hint" style={{ fontSize: 12, marginTop: 2 }}>
                    {summary.subtitle}
                  </div>
                  <div className="hint" style={{ fontSize: 11, marginTop: 3 }}>
                    {fmtThaiDate(draft.d)} {draft.t} น.
                    {showOwner ? ` · โดย ${draft.by}` : ""}
                  </div>
                </button>
                <div style={{ display: "flex", gap: 4, alignItems: "center", flexShrink: 0 }}>
                  {!isActive && (
                    <button
                      type="button"
                      className="btn sm"
                      disabled={busy}
                      onClick={() => onSelect(draft.key)}
                    >
                      เปิด
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn sm"
                    disabled={busy}
                    aria-label={`ลบร่าง ${summary.title}`}
                    title="ลบร่างนี้"
                    onClick={() => onDelete(draft.key)}
                  >
                    ลบ
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
