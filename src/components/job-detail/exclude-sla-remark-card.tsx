"use client";

import React, { useEffect, useState } from "react";
import {
  EXCLUDE_SLA_OTHER,
  formatExcludeSlaRemark,
  PRODUCTION_SLA_STANDARD_DAYS,
} from "@/lib/domain/exclude-sla";
import type { JobRecord } from "@/lib/domain/job-types";
import { dateOfMark, dayInStage, curSub } from "@/lib/domain/sla-engine";
import { diffWorkingDays } from "@/lib/domain/working-days";
import { ExcludeSlaRemarkFields } from "./exclude-sla-remark-fields";

export function ExcludeSlaRemarkCard({
  job,
  today,
  holidays,
  busy,
  canEdit,
  onSave,
}: {
  job: JobRecord;
  today: string;
  holidays: ReadonlySet<string>;
  busy: boolean;
  canEdit: boolean;
  onSave?: (payload: { excludeSlaRemark: string | null; excludeSlaNote: string }) => Promise<void> | void;
}) {
  const [editing, setEditing] = useState(false);
  const [remark, setRemark] = useState<string>(job.excludeSlaRemark ?? "");
  const [note, setNote] = useState<string>(job.excludeSlaNote ?? "");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) {
      setRemark(job.excludeSlaRemark ?? "");
      setNote(job.excludeSlaNote ?? "");
      setError("");
    }
  }, [job.excludeSlaRemark, job.excludeSlaNote, editing]);

  const formatted = formatExcludeSlaRemark(job.excludeSlaRemark, job.excludeSlaNote);
  const sub = curSub(job);
  const inProdEntry = job.history.find((h) => h.sub === "In Production");
  const grDate = dateOfMark(job, "gr");
  const relDate = job.soReleasedDate ?? dateOfMark(job, "releaseSo");
  const prodDays = inProdEntry
    ? diffWorkingDays(inProdEntry.d, relDate ?? grDate ?? today, holidays)
    : sub === "In Production"
      ? dayInStage(job, today, holidays)
      : 0;
  const exceedsStandard =
    (job.leadtime ?? PRODUCTION_SLA_STANDARD_DAYS) > PRODUCTION_SLA_STANDARD_DAYS ||
    prodDays > PRODUCTION_SLA_STANDARD_DAYS;

  async function handleSubmit() {
    if (remark === EXCLUDE_SLA_OTHER && !note.trim()) {
      setError("กรุณาระบุรายละเอียดเพิ่มเติมเมื่อเลือกเหตุผล อื่นๆ");
      return;
    }
    setError("");
    if (!onSave) return;
    await onSave({
      excludeSlaRemark: remark ? remark : null,
      excludeSlaNote: remark === EXCLUDE_SLA_OTHER ? note.trim() : "",
    });
    setEditing(false);
  }

  return (
    <div
      style={{
        marginTop: 12,
        padding: "12px 14px",
        borderRadius: 10,
        border: "1px solid var(--line)",
        background: formatted ? "#FFF6EC" : "var(--soft)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--navy)" }}>
            Exclude SLA Remark (เหตุผลกรณีสินค้าเข้า / ผลิตเกิน {PRODUCTION_SLA_STANDARD_DAYS} วัน)
          </div>
          <div style={{ marginTop: 4, fontSize: 13.5 }}>
            {formatted ? (
              <span className="chip bad">{formatted}</span>
            ) : (
              <span className="hint">
                ยังไม่ได้ระบุเหตุผล
                {exceedsStandard
                  ? ` · งานนี้เกินมาตรฐาน ${PRODUCTION_SLA_STANDARD_DAYS} วัน แนะนำให้ระบุเหตุผลเพื่อใช้กรองบน Dashboard`
                  : " · นับรวมในการคำนวณ SLA ตามปกติ"}
              </span>
            )}
          </div>
        </div>
        {canEdit && onSave && !editing && (
          <button type="button" className="btn sm" disabled={busy} onClick={() => setEditing(true)}>
            {formatted ? "แก้ไขเหตุผล" : "ระบุเหตุผล"}
          </button>
        )}
      </div>

      {editing && (
        <div
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: "1px dashed var(--line)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <ExcludeSlaRemarkFields
            remark={remark}
            note={note}
            selectLabel="เลือกเหตุผล Exclude SLA Remark"
            emptyOptionLabel="– ไม่ระบุ (นับ SLA ตามปกติ) –"
            onChangeRemark={(val) => {
              setRemark(val);
              setError("");
            }}
            onChangeNote={(val) => {
              setNote(val);
              setError("");
            }}
          />

          {error && <div style={{ color: "var(--org-d)", fontSize: 12.5, fontWeight: 600 }}>{error}</div>}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn sm"
              disabled={busy}
              onClick={() => {
                setEditing(false);
                setError("");
              }}
            >
              ยกเลิก
            </button>
            <button type="button" className="btn pri sm" disabled={busy} onClick={() => void handleSubmit()}>
              บันทึกเหตุผล
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
