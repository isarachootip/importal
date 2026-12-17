"use client";

import React from "react";
import { ROLE_TH } from "@/lib/domain/aw-constants";
import type { DraftEditLogEntry } from "@/lib/domain/job-types";
import { fmtThaiDate } from "@/lib/domain/working-days";

export function DraftEditLogCard({ logs }: { logs: DraftEditLogEntry[] }) {
  if (logs.length === 0) return null;
  const ordered = [...logs].reverse();

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 15 }}>
          🕒 ประวัติการแก้ไขฉบับร่าง ({logs.length})
        </h2>
        <span className="hint">บันทึกอัตโนมัติทุกครั้งที่มีการแก้ไขและโอนไปกับงานจริงเมื่อยืนยัน PI</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 260, overflowY: "auto" }}>
        {ordered.map((entry, idx) => (
          <div
            key={`${entry.d}-${entry.t}-${idx}`}
            style={{
              fontSize: 13,
              padding: "8px 12px",
              background: "var(--soft)",
              border: "1px solid var(--line)",
              borderRadius: 8,
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
              <b>
                {fmtThaiDate(entry.d)} {entry.t} น.
              </b>
              <span className="chip neu" style={{ fontSize: 11, padding: "1px 6px" }}>
                {ROLE_TH[entry.by] ?? entry.by}
              </span>
              <span style={{ fontWeight: 600 }}>{entry.user}</span>
            </div>
            <ul style={{ margin: "6px 0 0 18px", padding: 0, lineHeight: 1.5 }}>
              {entry.ch.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
