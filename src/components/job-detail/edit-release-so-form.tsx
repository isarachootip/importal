"use client";

import React, { useState } from "react";
import type { JobRecord } from "@/lib/domain/job-types";

export function EditReleaseSoInlineForm({
  job,
  today,
  busy,
  onCancel,
  onSave,
}: {
  job: JobRecord;
  today: string;
  busy: boolean;
  onCancel: () => void;
  onSave: (payload: { soNumber: string; soReleasedDate: string; note: string }) => void;
}) {
  const [soNumber, setSoNumber] = useState(job.soNumber ?? "");
  const [soReleasedDate, setSoReleasedDate] = useState(job.soReleasedDate ?? today);
  const [note, setNote] = useState("");

  return (
    <div
      style={{
        marginTop: 12,
        padding: 12,
        borderRadius: 10,
        background: "var(--soft)",
        border: "1px solid var(--line)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div style={{ fontWeight: 600, fontSize: 13 }}>แก้ไขข้อมูล Release SO (ระบบบันทึกประวัติการแก้ไข)</div>
      <div className="form">
        <label className="fld">
          SO Number
          <input placeholder="เช่น SO-2026-001" maxLength={80} value={soNumber} onChange={(e) => setSoNumber(e.target.value)} />
        </label>
        <label className="fld">
          วันที่ปล่อยตู้ (Release Date)
          <input type="date" value={soReleasedDate} onChange={(e) => setSoReleasedDate(e.target.value)} />
        </label>
      </div>
      <label className="fld">
        เหตุผล / หมายเหตุการแก้ไข <small>(ไม่บังคับ)</small>
        <input maxLength={300} placeholder="เช่น แก้ไขเลข SO ที่พิมพ์ผิด" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button type="button" className="btn sm" disabled={busy} onClick={onCancel}>ยกเลิก</button>
        <button
          type="button"
          className="btn sm pri"
          disabled={busy || !soReleasedDate}
          onClick={() => onSave({ soNumber, soReleasedDate, note })}
        >
          บันทึกข้อมูล SO
        </button>
      </div>
    </div>
  );
}
