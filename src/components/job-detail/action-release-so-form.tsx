"use client";

import React, { useState } from "react";
import { SaveDraftButton } from "@/components/ui/status-badges";
import type { DraftData, JobRecord } from "@/lib/domain/job-types";

export function ActionReleaseSoForm({
  job,
  today,
  draft,
  busy,
  onSaveDraft,
  onSubmitReleaseSo,
}: {
  job: JobRecord;
  today: string;
  draft: DraftData | undefined;
  busy: boolean;
  onSaveDraft: (values: Record<string, string | boolean>, fileNames: string[]) => void;
  onSubmitReleaseSo: (payload: {
    soNumber: string;
    soReleasedDate: string;
    linkUrl: string;
    files: File[];
    note: string;
  }) => void;
}) {
  const [confirmed, setConfirmed] = useState(() => draft?.v.confirmed !== false);
  const [soNumber, setSoNumber] = useState<string>(() =>
    typeof draft?.v.soNumber === "string" ? draft.v.soNumber : job.soNumber ?? ""
  );
  const [soReleasedDate, setSoReleasedDate] = useState<string>(() =>
    typeof draft?.v.soReleasedDate === "string" && draft.v.soReleasedDate
      ? draft.v.soReleasedDate
      : today
  );
  const [linkUrl, setLinkUrl] = useState<string>(() =>
    typeof draft?.v.linkUrl === "string" ? draft.v.linkUrl : ""
  );
  const [note, setNote] = useState<string>(() =>
    typeof draft?.v.note === "string" ? draft.v.note : ""
  );
  const [files, setFiles] = useState<File[]>([]);

  return (
    <div
      style={{
        marginTop: 16,
        paddingTop: 16,
        borderTop: "1px solid var(--line)",
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}
    >
      <div>
        <div style={{ fontWeight: 700, fontSize: 15, color: "#1D5E96" }}>
          Release SO (ปล่อยตู้สินค้า)
        </div>
        <div className="hint">
          บันทึกสถานะปล่อยตู้เพื่อแจ้ง MDSG และ Designer · ระบบจะเปลี่ยนสถานะเป็น Release SO (ขั้นที่ 5)
        </div>
      </div>

      <label className="fld" style={{ flexDirection: "row", alignItems: "center", gap: 8, fontWeight: 500 }}>
        <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
        ยืนยันปล่อยตู้สินค้าแล้ว (Release SO)
      </label>

      <div className="form">
        <label className="fld">
          <span>SO Number <small>(เลขที่ Sales Order · ไม่บังคับ)</small></span>
          <input
            placeholder="เช่น SO-2026-001"
            maxLength={80}
            value={soNumber}
            onChange={(e) => setSoNumber(e.target.value)}
          />
        </label>
        <label className="fld">
          <span>วันที่ปล่อยตู้ (Release Date) <span className="req">*</span></span>
          <input
            type="date"
            value={soReleasedDate}
            onChange={(e) => setSoReleasedDate(e.target.value)}
          />
        </label>
      </div>

      <div className="fld">
        <span>แนบเอกสารปล่อยตู้ หรือ Link Share Folder <small>(ไม่บังคับ · เช่น SO / BL / Packing List)</small></span>
        <div className="drop" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <input
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.xlsx,.csv"
            aria-label="แนบไฟล์เอกสาร Release SO"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
          <input
            placeholder="หรือกรอก Link Share Folder (https://…)"
            aria-label="Link เอกสาร Release SO"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
          />
        </div>
      </div>

      <label className="fld">
        หมายเหตุ
        <textarea
          rows={2}
          maxLength={1000}
          placeholder="รายละเอียดเพิ่มเติม เช่น เลขตู้ / รอบขนส่ง (ถ้ามี)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>

      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <SaveDraftButton
          onClick={() =>
            onSaveDraft(
              { confirmed, soNumber, soReleasedDate, linkUrl, note },
              files.map((f) => f.name)
            )
          }
        />
        <button
          type="button"
          className="btn pri"
          disabled={busy || !confirmed || !soReleasedDate}
          onClick={() => onSubmitReleaseSo({ soNumber, soReleasedDate, linkUrl, files, note })}
        >
          ยืนยัน Release SO (ปล่อยตู้)
        </button>
      </div>
    </div>
  );
}
