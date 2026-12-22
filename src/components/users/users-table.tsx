"use client";

import React from "react";
import type { StaffClientEntry } from "@/components/context/tracker-context-types";
import { isAllSdeptImportTeam } from "@/lib/domain/team-access";
import { ORG_LEVEL_LABELS, ROLE_LABELS } from "./team-style-helpers";

interface UsersTableProps {
  users: StaffClientEntry[];
  loading: boolean;
  onEdit: (user: StaffClientEntry) => void;
  onSetRole: (user: StaffClientEntry) => void;
  onToggleActive: (user: StaffClientEntry) => void;
  onDelete: (user: StaffClientEntry) => void;
}

export function UsersTable({
  users,
  loading,
  onEdit,
  onSetRole,
  onToggleActive,
  onDelete,
}: UsersTableProps) {
  return (
    <div className="card">
      <div className="scroll">
        <table className="tbl">
          <thead>
            <tr>
              <th style={{ width: "16%" }}>ชื่อ-นามสกุล</th>
              <th style={{ width: "9%" }}>ชื่อเล่น</th>
              <th style={{ width: "16%" }}>Email</th>
              <th style={{ width: "10%" }}>บทบาท</th>
              <th style={{ width: "15%" }}>ทีม Import</th>
              <th style={{ width: "6%" }}>ระดับ</th>
              <th style={{ width: "14%" }}>Product Group / Sdept</th>
              <th style={{ width: "6%" }}>สถานะ</th>
              <th style={{ width: "8%" }}>จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {loading && users.length === 0 ? (
              <tr>
                <td colSpan={9} className="hint">กำลังโหลดรายชื่อผู้ใช้งาน...</td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={9} className="hint">ไม่พบผู้ใช้งานตามเงื่อนไข</td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} style={u.isActive ? undefined : { opacity: 0.55, background: "#F8FAFC" }}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{u.fullName}</div>
                    {u.jobTitle && <div className="hint" style={{ fontSize: 11 }}>{u.jobTitle}</div>}
                  </td>
                  <td className="nw" style={{ fontWeight: 600 }}>{u.nickname || u.displayName}</td>
                  <td style={{ fontFamily: "monospace", fontSize: 12 }}>{u.email}</td>
                  <td className="nw">
                    {u.role === "admin" ? (
                      <span className="chip ok">{ROLE_LABELS[u.role] ?? u.role}</span>
                    ) : (
                      <span>{ROLE_LABELS[u.role] ?? u.role}</span>
                    )}
                  </td>
                  <td style={{ fontSize: 12 }}>{u.teamName || "–"}</td>
                  <td className="nw">
                    <span className="chip neu">{ORG_LEVEL_LABELS[u.orgLevel] ?? u.orgLevel}</span>
                  </td>
                  <td style={{ fontSize: 12 }}>
                    {u.productGroup && <div>{u.productGroup}</div>}
                    {u.sdeptCodes.length > 0 ? (
                      <div className="hint" style={{ fontSize: 11 }}>
                        Sdept: {u.sdeptCodes.join(", ")}
                      </div>
                    ) : isAllSdeptImportTeam(u.teamName) ? (
                      <div className="hint" style={{ fontSize: 11 }}>
                        Sdept: All Sdept
                      </div>
                    ) : null}
                    {!u.productGroup && u.sdeptCodes.length === 0 && !isAllSdeptImportTeam(u.teamName) && "–"}
                  </td>
                  <td className="nw">
                    <span className={`chip ${u.isActive ? "ok" : "bad"}`}>
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="nw">
                    <div style={{ display: "flex", gap: 6, flexWrap: "nowrap" }}>
                      <button type="button" className="btn sm pri" onClick={() => onSetRole(u)}>
                        ตั้งค่า Role
                      </button>
                      <button type="button" className="btn sm" onClick={() => onEdit(u)}>
                        แก้ไข
                      </button>
                      <button type="button" className="btn sm" onClick={() => onToggleActive(u)}>
                        {u.isActive ? "ปิด" : "เปิด"}
                      </button>
                      <button type="button" className="btn sm warn" onClick={() => onDelete(u)}>
                        ลบ
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
