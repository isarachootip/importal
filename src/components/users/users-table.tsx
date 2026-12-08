"use client";

import React from "react";
import type { StaffClientEntry } from "@/components/context/tracker-context-types";
import { getTeamBadgeStyle, getTeamRowStyle, ROLE_LABELS } from "./team-style-helpers";

interface UsersTableProps {
  users: StaffClientEntry[];
  loading: boolean;
  canEdit: boolean;
  onEdit: (user: StaffClientEntry) => void;
  onToggleActive: (user: StaffClientEntry) => void;
  onDelete: (user: StaffClientEntry) => void;
}

export function UsersTable({
  users,
  loading,
  canEdit,
  onEdit,
  onToggleActive,
  onDelete,
}: UsersTableProps) {
  const colCount = canEdit ? 7 : 6;

  return (
    <div className="card" style={{ overflowX: "auto" }}>
      <table>
        <thead>
          <tr>
            <th>ชื่อ-นามสกุล / ชื่อที่แสดง</th>
            <th>Email (ระบบส่งเมล)</th>
            <th>กลุ่ม / ทีม</th>
            <th>Product Group / Sdept</th>
            <th>ระดับ</th>
            <th>สถานะ</th>
            {canEdit && <th style={{ width: 170 }}>จัดการ</th>}
          </tr>
        </thead>
        <tbody>
          {loading && users.length === 0 ? (
            <tr><td colSpan={colCount} className="hint">กำลังโหลดรายชื่อผู้ใช้งาน...</td></tr>
          ) : users.length === 0 ? (
            <tr><td colSpan={colCount} className="hint">ไม่พบผู้ใช้งานตามเงื่อนไข</td></tr>
          ) : (
            users.map((u) => (
              <tr key={u.id} style={getTeamRowStyle(u.teamColor, u.isTeamLead, u.isActive)}>
                <td>
                  <div style={{ fontWeight: u.isTeamLead ? 700 : 600 }}>
                    {u.fullName}
                    {u.isTeamLead && (
                      <span style={{ ...getTeamBadgeStyle(u.teamColor, true), marginLeft: 8 }}>หัวหน้าทีม</span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.85 }}>
                    {u.displayName}
                    {u.jobTitle ? ` · ${u.jobTitle}` : ""}
                  </div>
                </td>
                <td style={{ fontFamily: "monospace", fontSize: 12 }}>{u.email}</td>
                <td>
                  <div>{ROLE_LABELS[u.role] ?? u.role}</div>
                  {u.teamName && (
                    <span style={{ ...getTeamBadgeStyle(u.teamColor, false), marginTop: 4 }}>{u.teamName}</span>
                  )}
                </td>
                <td style={{ fontSize: 12, maxWidth: 280 }}>
                  {u.productGroup || (u.sdeptCodes.length > 0 ? `Sdept: ${u.sdeptCodes.join(", ")}` : "–")}
                </td>
                <td><span className="chip neu">{u.orgLevel}</span></td>
                <td>
                  <span className={`chip ${u.isActive ? "ok" : "bad"}`}>{u.isActive ? "Active" : "ปิดใช้งาน"}</span>
                </td>
                {canEdit && (
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button type="button" className="btn sm" onClick={() => onEdit(u)}>แก้ไข</button>
                      <button type="button" className="btn sm" onClick={() => onToggleActive(u)}>
                        {u.isActive ? "ปิด" : "เปิด"}
                      </button>
                      <button type="button" className="btn sm" onClick={() => onDelete(u)}>ลบ</button>
                    </div>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
