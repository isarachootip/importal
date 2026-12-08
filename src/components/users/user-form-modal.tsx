"use client";

import React, { useState } from "react";
import type { StaffClientEntry } from "@/components/context/tracker-context-types";
import { IMPORT_TEAMS } from "@/lib/domain/directory-import-design";
import { ORG_LEVEL_VALUES, TRACKER_ROLE_VALUES } from "@/lib/validations/user-schemas";
import { ROLE_LABELS } from "./team-style-helpers";

interface UserFormModalProps {
  initial?: StaffClientEntry | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function UserFormModal({ initial, onClose, onSaved }: UserFormModalProps) {
  const isEdit = Boolean(initial);
  const [email, setEmail] = useState(initial?.email ?? "");
  const [fullName, setFullName] = useState(initial?.fullName ?? "");
  const [displayName, setDisplayName] = useState(initial?.displayName ?? "");
  const [nickname, setNickname] = useState(initial?.nickname ?? "");
  const [jobTitle, setJobTitle] = useState(initial?.jobTitle ?? "");
  const [role, setRole] = useState(initial?.role ?? "import");
  const [orgLevel, setOrgLevel] = useState(initial?.orgLevel ?? "DM");
  const [teamName, setTeamName] = useState(initial?.teamName ?? (initial ? "" : IMPORT_TEAMS[0].name));
  const [teamColor, setTeamColor] = useState(initial?.teamColor ?? (initial ? "" : "blue"));
  const [isTeamLead, setIsTeamLead] = useState(initial?.isTeamLead ?? false);
  const [productGroup, setProductGroup] = useState(initial?.productGroup ?? "");
  const [sdeptText, setSdeptText] = useState((initial?.sdeptCodes ?? []).join(", "));
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handleTeamSelect = (nextTeam: string) => {
    setTeamName(nextTeam);
    const preset = IMPORT_TEAMS.find((t) => t.name === nextTeam);
    if (preset) setTeamColor(preset.color);
    else if (!nextTeam) setTeamColor("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const sdeptCodes = sdeptText
        .split(/[,\s]+/)
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n > 0);

      const payload = {
        email: email.trim(),
        fullName: fullName.trim(),
        displayName: displayName.trim(),
        nickname: nickname.trim() || displayName.trim(),
        jobTitle: jobTitle.trim(),
        role,
        orgLevel,
        teamName: role === "import" ? teamName || undefined : undefined,
        teamColor: role === "import" && teamColor ? teamColor : null,
        isTeamLead,
        productGroup: productGroup.trim() || undefined,
        sdeptCodes,
        isActive,
      };

      const url = isEdit ? `/api/users/${encodeURIComponent(initial!.id)}` : "/api/users";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "บันทึกข้อมูลผู้ใช้งานไม่สำเร็จ");
      await onSaved();
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "เกิดข้อผิดพลาด");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 640, width: "95%" }} onClick={(e) => e.stopPropagation()}>
        <div className="mh">
          <b>{isEdit ? `แก้ไขผู้ใช้งาน · ${initial?.displayName}` : "เพิ่มผู้ใช้งานใหม่"}</b>
          <button type="button" className="btn sm" onClick={onClose}>ปิด</button>
        </div>
        <form onSubmit={handleSubmit} className="mb" style={{ display: "grid", gap: 12 }}>
          {err && <div className="chip bad" style={{ padding: "8px 12px" }}>{err}</div>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <label className="fld">
              ชื่อ-นามสกุล (Full Name) *
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="เช่น Thiranun Chiammanchit" />
            </label>
            <label className="fld">
              Email (ใช้ส่งเมลจากระบบ) *
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@chg.co.th" />
            </label>
            <label className="fld">
              ชื่อที่แสดง (Display Name) *
              <input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="เช่น คุณหมู" />
            </label>
            <label className="fld">
              ชื่อเล่น (Nickname)
              <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="เช่น คุณหมู" />
            </label>
            <label className="fld">
              กลุ่มบทบาท (Role) *
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {TRACKER_ROLE_VALUES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r] ?? r}</option>
                ))}
              </select>
            </label>
            <label className="fld">
              ระดับ (Org Level) *
              <select value={orgLevel} onChange={(e) => setOrgLevel(e.target.value)}>
                {ORG_LEVEL_VALUES.map((lv) => (
                  <option key={lv} value={lv}>{lv}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="fld">
            ตำแหน่ง (Job Title)
            <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="เช่น Global Sourcing Manager" />
          </label>

          {role === "import" && (
            <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 10 }}>
              <label className="fld">
                ทีม Import (3 กลุ่ม)
                <select value={teamName} onChange={(e) => handleTeamSelect(e.target.value)}>
                  <option value="">— ไม่ระบุทีม —</option>
                  {IMPORT_TEAMS.map((t) => (
                    <option key={t.name} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </label>
              <label className="fld">
                สีประจำทีม
                <select value={teamColor} onChange={(e) => setTeamColor(e.target.value)}>
                  <option value="">ไม่มี</option>
                  <option value="blue">สีฟ้า (ทีมคุณหมู)</option>
                  <option value="orange">สีส้ม (ทีมคุณกิ่ง)</option>
                  <option value="green">สีเขียว (ทีมคุณเก๋)</option>
                </select>
              </label>
            </div>
          )}

          <label className="fld">
            Product Group ที่ดูแล (ข้อความในวงเล็บ)
            <input value={productGroup} onChange={(e) => setProductGroup(e.target.value)} placeholder="เช่น Floor&Tile, Lighting, Tools" />
          </label>

          {role === "mdsg" && (
            <label className="fld">
              Sdept ที่ดูแล (คั่นด้วยจุลภาค เช่น 102, 116, 203)
              <input value={sdeptText} onChange={(e) => setSdeptText(e.target.value)} placeholder="102, 116, 203" />
            </label>
          )}

          <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
            <label style={{ display: "flex", gap: 6, alignItems: "center", cursor: "pointer", fontSize: 13 }}>
              <input type="checkbox" checked={isTeamLead} onChange={(e) => setIsTeamLead(e.target.checked)} />
              <b>หัวหน้าทีม (แถบสีเข้ม · รับ CC อัตโนมัติเมื่อส่งเมลให้ลูกทีม)</b>
            </label>
            <label style={{ display: "flex", gap: 6, alignItems: "center", cursor: "pointer", fontSize: 13 }}>
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              เปิดใช้งาน (Active)
            </label>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
            <button type="button" className="btn" onClick={onClose} disabled={busy}>ยกเลิก</button>
            <button type="submit" className="btn primary" disabled={busy}>
              {busy ? "กำลังบันทึก..." : isEdit ? "บันทึกการแก้ไข" : "เพิ่มผู้ใช้งาน"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
