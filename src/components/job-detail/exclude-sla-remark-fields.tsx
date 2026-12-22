"use client";

import React from "react";
import { EXCLUDE_SLA_OTHER, EXCLUDE_SLA_REMARKS } from "@/lib/domain/exclude-sla";

export function ExcludeSlaRemarkFields({
  remark,
  note,
  selectLabel = "Exclude SLA Remark",
  emptyOptionLabel = "– ไม่ระบุ –",
  notePlaceholder = "เช่น รอเปลี่ยนแม่พิมพ์ / ติดปัญหาท่าเรือ",
  onChangeRemark,
  onChangeNote,
}: {
  remark: string;
  note: string;
  selectLabel?: string;
  emptyOptionLabel?: string;
  notePlaceholder?: string;
  onChangeRemark: (value: string) => void;
  onChangeNote: (value: string) => void;
}) {
  return (
    <>
      <label className="fld">
        <span>{selectLabel}</span>
        <select
          aria-label={selectLabel}
          value={remark}
          onChange={(e) => onChangeRemark(e.target.value)}
        >
          <option value="">{emptyOptionLabel}</option>
          {EXCLUDE_SLA_REMARKS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </label>

      {remark === EXCLUDE_SLA_OTHER && (
        <label className="fld">
          <span>
            ระบุรายละเอียดเพิ่มเติม <span className="req">*</span>
          </span>
          <input
            type="text"
            maxLength={500}
            placeholder={notePlaceholder}
            value={note}
            onChange={(e) => onChangeNote(e.target.value)}
          />
        </label>
      )}
    </>
  );
}
