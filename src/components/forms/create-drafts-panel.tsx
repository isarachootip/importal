"use client";

import React from "react";
import {
  type DraftAccessActor,
  isDraftOwner,
  summarizeCreateDraft,
} from "@/lib/domain/create-drafts";
import type { DraftData } from "@/lib/domain/job-types";
import { fmtThaiDate } from "@/lib/domain/working-days";

interface CreateDraftsPanelProps {
  drafts: DraftData[];
  totalCount: number;
  activeDraftKey: string | null;
  actor: DraftAccessActor;
  busy?: boolean;
  onSelect: (draftKey: string) => void;
  onCreateNew: () => void;
  onDelete: (draftKey: string) => void;
}

export function CreateDraftsPanel({
  drafts,
  totalCount,
  activeDraftKey,
  actor,
  busy = false,
  onSelect,
  onCreateNew,
  onDelete,
}: CreateDraftsPanelProps) {
  const isFiltered = drafts.length !== totalCount;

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
          📝 แบบร่างที่บันทึกไว้ ({isFiltered ? `${drafts.length}/${totalCount}` : totalCount})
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
          {totalCount === 0
            ? "ยังไม่มีแบบร่างที่บันทึกไว้ · กรอกข้อมูลแล้วกด บันทึกร่าง เพื่อออกเลข Job No. เก็บไว้ทำต่อได้หลายรายการ"
            : "ไม่พบแบบร่างตามคำค้นหาหรือตัวกรองที่เลือก"}
        </div>
      ) : (
        <div className="draft-list">
          {drafts.map((draft) => {
            const summary = summarizeCreateDraft(draft);
            const isActive = draft.key === activeDraftKey;
            const foreign = !isDraftOwner(draft, actor);
            const editCount = draft.editLogs?.length ?? 0;

            return (
              <div key={draft.key} className={`draft-item${isActive ? " active" : ""}`}>
                <button
                  type="button"
                  className="draft-item-main"
                  disabled={busy}
                  onClick={() => onSelect(draft.key)}
                  title="คลิกเพื่อเปิดร่างนี้มากรอกต่อหรือยืนยันด้วยเลขที่ PI"
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <b style={{ fontSize: 13, color: "var(--ink)" }}>{summary.title}</b>
                    {summary.hasPi && summary.jobNo && (
                      <span className="chip neu" style={{ fontSize: 11, padding: "1px 6px" }}>
                        PI: {summary.pi}
                      </span>
                    )}
                    {summary.subDrafts.length > 0 && (
                      <span className="chip ok" style={{ fontSize: 11, padding: "1px 6px" }}>
                        {summary.subDrafts.length} ร่างย่อย
                      </span>
                    )}
                    {isActive && (
                      <span
                        className="chip"
                        style={{ background: "#EEF6EE", color: "#1E7B34", fontSize: 11, padding: "1px 6px" }}
                      >
                        กำลังแก้ไข
                      </span>
                    )}
                    {foreign && (
                      <span className="chip bad" style={{ fontSize: 11, padding: "1px 6px" }}>
                        ของ {summary.ownerLabel}
                      </span>
                    )}
                  </div>
                  <div className="hint" style={{ fontSize: 12, marginTop: 2 }}>
                    {summary.subtitle}
                  </div>
                  <div className="hint" style={{ fontSize: 11, marginTop: 3 }}>
                    {fmtThaiDate(draft.d)} {draft.t} น. · ล่าสุดโดย {draft.by}
                    {editCount > 1 ? ` · แก้ไข ${editCount - 1} ครั้ง` : ""}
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
