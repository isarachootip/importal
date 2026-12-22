"use client";

import React from "react";
import type { ExcludeSlaSummaryData } from "@/lib/domain/exclude-sla";
import { pctText } from "./dash-shared";

export function ExcludeSlaActiveBanner({
  selectedRemarks,
  excludedCount,
  totalBaseCount,
  onClear,
}: {
  selectedRemarks: readonly string[];
  excludedCount: number;
  totalBaseCount: number;
  onClear: () => void;
}) {
  if (selectedRemarks.length === 0) return null;

  return (
    <div
      className="notice"
      role="status"
      style={{
        marginTop: 12,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
        <b>ยกเว้นจากการคำนวณ SLA:</b>
        <span>
          ตัดออก <b>{excludedCount}</b> จาก {totalBaseCount} รายการ
        </span>
        {selectedRemarks.map((remark) => (
          <span key={remark} className="chip bad">
            {remark}
          </span>
        ))}
      </div>
      <button type="button" className="btn sm" onClick={onClear}>
        ล้างการยกเว้น
      </button>
    </div>
  );
}

export function DashExcludeSlaSummaryCard({
  summary,
  title = "สรุปเหตุผล Exclude SLA Remark (สินค้าเข้า / ผลิตเกิน 55 วัน)",
}: {
  summary: ExcludeSlaSummaryData;
  title?: string;
}) {
  const maxCount = Math.max(1, ...summary.rows.map((r) => r.count));

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>{title}</h2>
          <div className="hint" style={{ marginTop: 2 }}>
            แสดงจำนวนงานตามเหตุผลก่อนตัดด้วยตัวกรอง Exclude SLA Remark · ระบุเหตุผลแล้ว{" "}
            <b>{summary.totalTagged}</b> จาก {summary.totalJobs} PI
            {summary.totalExcluded > 0 && (
              <>
                {" "}· <b style={{ color: "var(--org-d)" }}>ยกเว้นอยู่ {summary.totalExcluded} PI</b>
              </>
            )}
          </div>
        </div>
        {summary.totalExcluded > 0 ? (
          <span className="chip bad">ยกเว้นจากการคำนวณ {summary.totalExcluded} รายการ</span>
        ) : (
          <span className="chip neu">ไม่ยกเว้นรายการ</span>
        )}
      </div>

      <div className="scroll">
        <table className="tbl sm">
          <thead>
            <tr>
              <th>เหตุผล (Exclude SLA Remark)</th>
              <th style={{ width: "32%" }}>สัดส่วน</th>
              <th className="r">จำนวน PI</th>
              <th className="r">% จากทั้งหมด</th>
              <th>สถานะในการคำนวณ</th>
            </tr>
          </thead>
          <tbody>
            {summary.rows.map((row) => (
              <tr
                key={row.remark}
                style={row.isExcluded ? { background: "#FFF6EC" } : undefined}
              >
                <td style={{ fontWeight: row.count > 0 || row.isExcluded ? 600 : 400 }}>
                  {row.remark}
                </td>
                <td>
                  <div className="bar" style={{ height: 10 }}>
                    <div
                      style={{
                        width: `${row.count > 0 ? (row.count / maxCount) * 100 : 0}%`,
                        background: row.isExcluded ? "var(--org)" : "var(--accent)",
                      }}
                    />
                  </div>
                </td>
                <td className="r" style={{ fontWeight: row.count > 0 ? 700 : 400 }}>
                  {row.count}
                </td>
                <td className="r">{pctText(row.count, summary.totalJobs)}</td>
                <td>
                  {row.isExcluded ? (
                    <span className="chip bad">ยกเว้นอยู่</span>
                  ) : (
                    <span className="chip ok">นับในการคำนวณ</span>
                  )}
                </td>
              </tr>
            ))}
            <tr className="tot">
              <td>รวมงานที่มี Exclude SLA Remark</td>
              <td />
              <td className="r">{summary.totalTagged}</td>
              <td className="r">{pctText(summary.totalTagged, summary.totalJobs)}</td>
              <td className="hint" style={{ fontWeight: 500 }}>
                ยังไม่ระบุเหตุผล {Math.max(0, summary.totalJobs - summary.totalTagged)} PI
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
