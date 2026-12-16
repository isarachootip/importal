"use client";

import React from "react";
import { OpenLinkButton } from "@/components/ui/open-link-button";
import { MAX_FOLDER_LINKS } from "@/lib/domain/folder-links";

export function FolderLinksField({
  folders,
  onChange,
}: {
  folders: string[];
  onChange: (next: string[]) => void;
}) {
  const rows = folders.length > 0 ? folders : [""];
  const filledCount = rows.filter((u) => u.trim().length > 0).length;

  function updateRow(idx: number, val: string) {
    onChange(rows.map((item, i) => (i === idx ? val : item)));
  }

  function addRow() {
    if (rows.length >= MAX_FOLDER_LINKS) return;
    onChange([...rows, ""]);
  }

  function removeRow(idx: number) {
    if (rows.length <= 1) return;
    onChange(rows.filter((_, i) => i !== idx));
  }

  return (
    <div className="fld full" style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span>
            Link Share Folder · Data for designing Packaging <span className="req">*</span>
          </span>
          {rows.length > 1 && (
            <span className="chip neu" style={{ fontSize: 11, fontWeight: 500, padding: "1px 8px" }}>
              {filledCount}/{rows.length} แบบร่าง
            </span>
          )}
        </span>
        <button
          type="button"
          className="btn sm"
          disabled={rows.length >= MAX_FOLDER_LINKS}
          onClick={addRow}
          title="เพิ่มลิงก์ Share Folder สำหรับแบบร่างเพิ่มเติมใน PI เดียวกัน"
        >
          + เพิ่มลิงก์แบบร่าง
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {rows.map((url, idx) => (
          <div key={idx} style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span
              className="chip neu"
              style={{ fontSize: 11, fontWeight: 600, minWidth: 74, textAlign: "center", flexShrink: 0 }}
            >
              แบบร่าง {idx + 1}
            </span>
            <input
              type="url"
              aria-label={`Link Share Folder แบบร่าง ${idx + 1}`}
              value={url}
              placeholder={
                idx === 0
                  ? "https://… (ตั้งชื่อ Folder เป็นเลขที่ PI)"
                  : `https://… (ลิงก์ Share Folder แบบร่าง ${idx + 1})`
              }
              style={{ flex: 1, minWidth: 0, fontWeight: 400 }}
              onChange={(e) => updateRow(idx, e.target.value)}
            />
            <OpenLinkButton
              url={url}
              ariaLabel={`เปิดลิงก์แบบร่าง ${idx + 1} ในแท็บใหม่`}
            />
            {rows.length > 1 && (
              <button
                type="button"
                className="btn sm"
                aria-label={`ลบลิงก์แบบร่าง ${idx + 1}`}
                onClick={() => removeRow(idx)}
                style={{ flexShrink: 0 }}
              >
                ลบ
              </button>
            )}
          </div>
        ))}
      </div>

      <small>
        1 PI สามารถเพิ่มได้หลายลิงก์แบบร่าง · ใน Folder ควรมี: Product information · Product&apos;s Pictures · Packaging&apos;s Size &amp; Dimension · Reference Design · Package Design · มอก. · Shipping Mark
      </small>
    </div>
  );
}
