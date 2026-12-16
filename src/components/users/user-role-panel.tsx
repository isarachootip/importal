"use client";

import React, { useState } from "react";
import type { StaffClientEntry } from "@/components/context/tracker-context-types";
import { ORG_LEVEL_VALUES, TRACKER_ROLE_VALUES } from "@/lib/validations/user-schemas";
import { ORG_LEVEL_LABELS, ROLE_LABELS } from "./team-style-helpers";

interface UserRolePanelProps {
  user: StaffClientEntry;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}

export function UserRolePanel({ user, onCancel, onSaved }: UserRolePanelProps) {
  const [role, setRole] = useState(user.role);
  const [orgLevel, setOrgLevel] = useState(user.orgLevel);
  const [isAdmin, setIsAdmin] = useState(user.isAdmin);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(user.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, orgLevel, isAdmin }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "บันทึก Role ไม่สำเร็จ");
      await onSaved();
      onCancel();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "เกิดข้อผิดพลาด");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card" style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h2 style={{ margin: 0 }}>ตั้งค่า Role · {user.fullName} ({user.nickname || user.displayName})</h2>
        <button type="button" className="btn sm" onClick={onCancel}>
          ← กลับรายชื่อผู้ใช้งาน
        </button>
      </div>

      <div className="info">
        <b>Email:</b> {user.email}
        {user.teamName ? ` · ทีม: ${user.teamName}` : ""}
      </div>

      <form onSubmit={handleSave} style={{ display: "grid", gap: 16 }}>
        {err && <div className="chip bad" style={{ padding: "8px 12px" }}>{err}</div>}

        <div className="form">
          <label className="fld">
            บทบาทงาน (Role)
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {TRACKER_ROLE_VALUES.map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r] ?? r}</option>
              ))}
            </select>
          </label>
          <label className="fld">
            ระดับ (Org Level)
            <select value={orgLevel} onChange={(e) => setOrgLevel(e.target.value)}>
              {ORG_LEVEL_VALUES.map((lv) => (
                <option key={lv} value={lv}>{ORG_LEVEL_LABELS[lv] ?? lv}</option>
              ))}
            </select>
            <small>หัวหน้าทีม Import ใช้ระดับ SR_MGR เพื่อรับ CC อีเมลลูกทีมอัตโนมัติ</small>
          </label>
        </div>

        <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer", fontSize: 14 }}>
          <input type="checkbox" checked={isAdmin} onChange={(e) => setIsAdmin(e.target.checked)} />
          <b>เปิดสิทธิ์ Admin (เข้าถึงเมนู เกณฑ์การวัด, แจ้งเตือน Email และจัดการผู้ใช้งาน)</b>
        </label>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button type="button" className="btn" onClick={onCancel} disabled={busy}>ยกเลิก</button>
          <button type="submit" className="btn pri" disabled={busy}>
            {busy ? "กำลังบันทึก..." : "บันทึก Role"}
          </button>
        </div>
      </form>
    </div>
  );
}
