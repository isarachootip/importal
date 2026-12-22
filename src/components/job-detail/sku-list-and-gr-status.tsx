"use client";

import React, { useState } from "react";
import type { JobRecord, JobSkuEntry } from "@/lib/domain/job-types";
import { curEntry, dateOfMark, slaOf, totalSla } from "@/lib/domain/sla-engine";
import { addWorkingDays, diffWorkingDays, fmtThaiDate } from "@/lib/domain/working-days";
import { EditReleaseSoInlineForm } from "./edit-release-so-form";
import { ExcludeSlaRemarkCard } from "./exclude-sla-remark-card";

export function SkuListTable({ list, showGr }: { list: JobSkuEntry[]; showGr: boolean }) {
  return (
    <div className="scroll" style={{ maxHeight: 260, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 8 }}>
      <table className="tbl sm">
        <thead>
          <tr><th>#</th><th>SKU</th><th>วันที่สร้าง SKU (MMS)</th>{showGr && <th>Goods Received (API)</th>}</tr>
        </thead>
        <tbody>
          {list.map((x, i) => (
            <tr key={`${x.sku}-${i}`}>
              <td className="hint">{i + 1}</td>
              <td>{x.sku}</td>
              <td>{fmtThaiDate(x.created)}</td>
              {showGr && (
                <td>{x.gr ? <span className="chip ok">รับแล้ว {fmtThaiDate(x.gr)}</span> : <span className="chip neu">รอรับ</span>}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProductionAndGrStatusView({
  job,
  mode,
  today,
  holidays,
  busy,
  canEditSo = false,
  canEditExcludeSla = false,
  onTriggerGrSync,
  onUpdateReleaseSo,
  onUpdateExcludeSla,
}: {
  job: JobRecord;
  mode: "In Production" | "Release SO" | "Goods Received";
  today: string;
  holidays: ReadonlySet<string>;
  busy: boolean;
  canEditSo?: boolean;
  canEditExcludeSla?: boolean;
  onTriggerGrSync: () => void;
  onUpdateReleaseSo?: (payload: { soNumber: string; soReleasedDate: string; note: string }) => Promise<void> | void;
  onUpdateExcludeSla?: (payload: { excludeSlaRemark: string | null; excludeSlaNote: string }) => Promise<void> | void;
}) {
  const [editingSo, setEditingSo] = useState(false);

  if (mode === "Goods Received") {
    const grDate = dateOfMark(job, "gr");
    const used = diffWorkingDays(job.piDate, grDate, holidays);
    const tot = totalSla(job);
    const receivedSkus = job.skus.filter((x) => Boolean(x.gr)).length;
    const relDate = job.soReleasedDate ?? dateOfMark(job, "releaseSo");
    return (
      <>
        <div className="info">
          สินค้าเข้าแล้วเมื่อ <b>{fmtThaiDate(grDate)}</b> (API: PI + SKU) · ใช้เวลารวม {used} วัน จาก SLA {tot} วัน →{" "}
          {used <= tot ? <b style={{ color: "var(--blue-d)" }}>On-time</b> : <b style={{ color: "var(--org-d)" }}>Delay</b>}
          {(job.soNumber || relDate) && (
            <div className="hint" style={{ marginTop: 4 }}>
              Release SO (ปล่อยตู้){job.soNumber ? ` · SO: ${job.soNumber}` : ""}{relDate ? ` · วันที่ปล่อยตู้ ${fmtThaiDate(relDate)}` : ""}
            </div>
          )}
          <div className="hint" style={{ marginTop: 4 }}>
            วันที่สินค้าเข้า = วันที่ SKU แรกเข้า{job.skus.length > 0 ? ` · รับแล้ว ${receivedSkus}/${job.skus.length} SKU` : ""}
          </div>
        </div>
        <ExcludeSlaRemarkCard job={job} today={today} holidays={holidays} busy={busy} canEdit={canEditExcludeSla} onSave={onUpdateExcludeSla} />
        {job.skus.length > 0 && <div style={{ marginTop: 12 }}><SkuListTable list={job.skus} showGr /></div>}
        {job.skus.some((x) => !x.gr) && (
          <div style={{ marginTop: 10 }}>
            <button type="button" className="btn sm" disabled={busy} onClick={onTriggerGrSync}>
              จำลองเรียก API รับ SKU ที่เหลือ (Demo)
            </button>
          </div>
        )}
      </>
    );
  }

  if (mode === "Release SO") {
    const relDate = job.soReleasedDate ?? curEntry(job).d;
    const etaGr = addWorkingDays(curEntry(job).d, slaOf(job) ?? 20, holidays);
    const received = job.skus.filter((x) => Boolean(x.gr)).length;
    return (
      <>
        <div className="info" style={{ borderLeft: "4px solid #1D5E96" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, flexWrap: "wrap" }}>
            <div>
              <b style={{ color: "#1D5E96" }}>ปล่อยตู้สินค้าแล้ว (Release SO)</b>
              {job.soNumber && <> · SO: <b>{job.soNumber}</b></>}
              {" · "}วันที่ปล่อยตู้ <b>{fmtThaiDate(relDate)}</b>
              {job.poNumber && <> · PO: {job.poNumber}</>}
              <br />
              Inspection / Logistic SLA 20 วัน · คาดว่าสินค้าเข้า <b>{fmtThaiDate(etaGr)}</b> · SKU {job.skus.length} รายการ · <b>รับแล้ว {received}/{job.skus.length}</b>
            </div>
            {canEditSo && onUpdateReleaseSo && !editingSo && (
              <button type="button" className="btn sm" onClick={() => setEditingSo(true)}>
                แก้ไขข้อมูล SO
              </button>
            )}
          </div>
        </div>
        {editingSo && onUpdateReleaseSo && (
          <EditReleaseSoInlineForm
            job={job}
            today={today}
            busy={busy}
            onCancel={() => setEditingSo(false)}
            onSave={async (payload) => {
              await onUpdateReleaseSo(payload);
              setEditingSo(false);
            }}
          />
        )}
        <div className="hint" style={{ margin: "12px 0" }}>
          สินค้าปล่อยตู้แล้ว อยู่ระหว่างขนส่ง · ระบบจะเรียก API ดึงสถานะ Goods Received ด้วยเลข PI + SKU (วันที่สินค้าเข้าของ PI = วันที่ SKU แรกเข้า)
        </div>
        <ExcludeSlaRemarkCard job={job} today={today} holidays={holidays} busy={busy} canEdit={canEditExcludeSla} onSave={onUpdateExcludeSla} />
        {job.skus.length > 0 && <div style={{ marginTop: 12 }}><SkuListTable list={job.skus} showGr /></div>}
        <div style={{ marginTop: 12 }}>
          <button type="button" className="btn pri" disabled={busy} onClick={onTriggerGrSync}>
            จำลองเรียก API Goods Received (Demo)
          </button>
        </div>
      </>
    );
  }

  const prodEta = addWorkingDays(curEntry(job).d, slaOf(job) ?? 55, holidays);
  const received = job.skus.filter((x) => Boolean(x.gr)).length;
  return (
    <>
      <div className="info">
        ส่ง AW ให้โรงงานแล้ว · Production Leadtime <b>{job.leadtime ?? 55} วัน</b> (+ Inspection/Logistic 20 วันหลังปล่อยตู้){job.poNumber ? ` · PO: ${job.poNumber}` : ""}
        <br />คาดว่าผลิตเสร็จพร้อมปล่อยตู้ <b>{fmtThaiDate(prodEta)}</b> · SKU {job.skus.length} รายการ · <b>รับแล้ว {received}/{job.skus.length}</b>
      </div>
      <ExcludeSlaRemarkCard job={job} today={today} holidays={holidays} busy={busy} canEdit={canEditExcludeSla} onSave={onUpdateExcludeSla} />
      {job.skus.length > 0 && <div style={{ marginTop: 12 }}><SkuListTable list={job.skus} showGr /></div>}
    </>
  );
}
