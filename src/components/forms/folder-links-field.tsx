"use client";

import React from "react";
import { OpenLinkButton } from "@/components/ui/open-link-button";
import { MAX_FOLDER_LINKS } from "@/lib/domain/folder-links";
import type { SubDraftEntry } from "@/lib/domain/job-types";

export function FolderLinksField({
  subDrafts,
  onChange,
}: {
  subDrafts: SubDraftEntry[];
  onChange: (next: SubDraftEntry[]) => void;
}) {
  const rows: SubDraftEntry[] =
    subDrafts.length > 0 ? subDrafts : [{ label: "", url: "", note: "" }];
  const filledCount = rows.filter((r) => r.url.trim().length > 0).length;

  function updateRow(idx: number, patch: Partial<SubDraftEntry>) {
    onChange(rows.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function addRow() {
    if (rows.length >= MAX_FOLDER_LINKS) return;
    onChange([...rows, { label: "", url: "", note: "" }]);
  }

  function removeRow(idx: number) {
    if (rows.length <= 1) return;
    onChange(rows.filter((_, i) => i !== idx));
  }

  return (
    <div className="fld full" style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span>
            ร่างย่อย &amp; Link Share Folder · Data for designing Packaging <span className="req">*</span>
          </span>
          <span className="chip neu" style={{ fontSize: 11, fontWeight: 500, padding: "1px 8px" }}>
            {filledCount}/{rows.length} ร่างย่อย
          </span>
        </span>
        <button
          type="button"
          className="btn sm"
          disabled={rows.length >= MAX_FOLDER_LINKS}
          onClick={addRow}
          title="เพิ่ม link design ย่อยเพิ่มเติมในงานเดียวกัน"
        >
          + เพิ่ม link design ย่อย
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {rows.map((item, idx) => (
          <div key={idx} className="subdraft-row">
            <div className="subdraft-row-head">
              <span
                className="chip neu"
                style={{ fontSize: 11, fontWeight: 700, minWidth: 74, textAlign: "center" }}
              >
                ร่างย่อย {idx + 1}
              </span>
              <input
                type="text"
                aria-label={`ชื่อร่างย่อย ${idx + 1}`}
                value={item.label}
                maxLength={120}
                placeholder={`ชื่อร่างย่อย ${idx + 1} (เช่น Color Box รุ่น 12 ชิ้น / Sticker)`}
                style={{ flex: "1 1 200px", fontWeight: 500 }}
                onChange={(e) => updateRow(idx, { label: e.target.value })}
              />
              {rows.length > 1 && (
                <button
                  type="button"
                  className="btn sm"
                  aria-label={`ลบร่างย่อย ${idx + 1}`}
                  onClick={() => removeRow(idx)}
                >
                  ลบ
                </button>
              )}
            </div>

            <div className="subdraft-row-body">
              <input
                type="url"
                aria-label={`Link Share Folder ร่างย่อย ${idx + 1}`}
                value={item.url}
                placeholder="https://… (ลิงก์ Share Folder สำหรับออกแบบ)"
                style={{ flex: "2 1 280px", fontWeight: 400 }}
                onChange={(e) => updateRow(idx, { url: e.target.value })}
              />
              <OpenLinkButton
                url={item.url}
                ariaLabel={`เปิดลิงก์ร่างย่อย ${idx + 1} ในแท็บใหม่`}
              />
              <input
                type="text"
                aria-label={`หมายเหตุร่างย่อย ${idx + 1}`}
                value={item.note}
                maxLength={300}
                placeholder="หมายเหตุสั้นๆ (ถ้ามี)"
                style={{ flex: "1 1 180px", fontWeight: 400 }}
                onChange={(e) => updateRow(idx, { note: e.target.value })}
              />
            </div>
          </div>
        ))}
      </div>

      <small>
        1 งานสามารถเพิ่มได้หลายร่างย่อย (สูงสุด {MAX_FOLDER_LINKS} รายการ) · ใน Folder ควรมี: Product information · Product&apos;s Pictures · Packaging&apos;s Size &amp; Dimension · Reference Design · Package Design · มอก. · Shipping Mark
      </small>
    </div>
  );
}
