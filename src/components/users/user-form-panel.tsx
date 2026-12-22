"use client";

import React, { useState } from "react";
import type { StaffClientEntry } from "@/components/context/tracker-context-types";
import { IMPORT_TEAMS, SDEPT_MASTER } from "@/lib/domain/directory-import-design";
import { getDefaultSdeptsForTeam, isAllSdeptImportTeam } from "@/lib/domain/team-access";
import { ORG_LEVEL_VALUES, TRACKER_ROLE_VALUES } from "@/lib/validations/user-schemas";
import { ORG_LEVEL_LABELS, ROLE_LABELS } from "./team-style-helpers";

interface UserFormPanelProps {
  initial?: StaffClientEntry | null;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}

export function UserFormPanel({ initial, onCancel, onSaved }: UserFormPanelProps) {
  const isEdit = Boolean(initial);
  const [email, setEmail] = useState(initial?.email ?? "");
  const [fullName, setFullName] = useState(initial?.fullName ?? "");
  const [nickname, setNickname] = useState(initial?.nickname ?? initial?.displayName ?? "");
  const [jobTitle, setJobTitle] = useState(initial?.jobTitle ?? "");
  const [role, setRole] = useState(initial?.role ?? "import");
  const [orgLevel, setOrgLevel] = useState(initial?.orgLevel ?? "DM");
  const [teamName, setTeamName] = useState(initial?.teamName ?? (isEdit ? "" : IMPORT_TEAMS[0].name));
  const [productGroup, setProductGroup] = useState(initial?.productGroup ?? "");
  const [sdeptCodes, setSdeptCodes] = useState<number[]>(
    initial?.sdeptCodes ?? (isEdit ? [] : getDefaultSdeptsForTeam(IMPORT_TEAMS[0].name))
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handleTeamChange = (nextTeam: string) => {
    setTeamName(nextTeam);
    if (!isEdit || sdeptCodes.length === 0 || isAllSdeptImportTeam(nextTeam)) {
      setSdeptCodes(getDefaultSdeptsForTeam(nextTeam));
    }
  };

  const toggleSdept = (code: number) => {
    setSdeptCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code].sort((a, b) => a - b)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const payload = {
        email: email.trim(),
        fullName: fullName.trim(),
        nickname: nickname.trim(),
        displayName: nickname.trim(),
        jobTitle: jobTitle.trim(),
        role,
        orgLevel,
        teamName: role === "import" ? teamName || undefined : undefined,
        productGroup: productGroup.trim() || undefined,
        sdeptCodes: role === "import" || role === "mdsg" ? sdeptCodes : [],
        isAdmin: role === "admin",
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
        <h2 style={{ margin: 0 }}>
          {isEdit ? `แก้ไขผู้ใช้งาน · ${initial?.nickname || initial?.displayName}` : "เพิ่มผู้ใช้งานใหม่"}
        </h2>
        <button type="button" className="btn sm" onClick={onCancel}>
          ← กลับรายชื่อผู้ใช้งาน
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 16 }}>
        {err && <div className="chip bad" style={{ padding: "8px 12px" }}>{err}</div>}

        <div className="form">
          <label className="fld">
            <span>ชื่อ-นามสกุล <span className="req">*</span></span>
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="เช่น Thiranun Chiammanchit" />
          </label>
          <label className="fld">
            <span>ชื่อเล่น <span className="req">*</span></span>
            <input required value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="เช่น คุณหมู" />
          </label>
          <label className="fld">
            <span>Email <span className="req">*</span></span>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@chg.co.th" />
          </label>
          <label className="fld">
            <span>บทบาท <span className="req">*</span></span>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {TRACKER_ROLE_VALUES.map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r] ?? r}</option>
              ))}
            </select>
          </label>
          <label className="fld">
            <span>ระดับ <span className="req">*</span></span>
            <select value={orgLevel} onChange={(e) => setOrgLevel(e.target.value)}>
              {ORG_LEVEL_VALUES.map((lv) => (
                <option key={lv} value={lv}>{ORG_LEVEL_LABELS[lv] ?? lv}</option>
              ))}
            </select>
          </label>
          <label className="fld">
            ตำแหน่ง
            <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="เช่น Global Sourcing Manager" />
          </label>

          {role === "import" && (
            <label className="fld">
              ทีม Import
              <select value={teamName} onChange={(e) => handleTeamChange(e.target.value)}>
                <option value="">— ไม่ระบุทีม —</option>
                {IMPORT_TEAMS.map((t) => (
                  <option key={t.name} value={t.name}>{t.name}</option>
                ))}
              </select>
            </label>
          )}

          <label className="fld">
            Product Group
            <input value={productGroup} onChange={(e) => setProductGroup(e.target.value)} placeholder="เช่น Floor&Tile, Lighting, Tools" />
          </label>
        </div>

        {(role === "import" || role === "mdsg") && (
          <div className="fld">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <span>
                กลุ่มสินค้าที่รับผิดชอบ (Sdept) ·{" "}
                {role === "import" && isAllSdeptImportTeam(teamName) && sdeptCodes.length === 0
                  ? "All Sdept (ดูแลทุกกลุ่มสินค้า)"
                  : `เลือกแล้ว ${sdeptCodes.length} รายการ`}
              </span>
              {role === "import" && teamName && (
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => setSdeptCodes(getDefaultSdeptsForTeam(teamName))}
                >
                  ใช้ค่ามาตรฐานของทีม {teamName}
                </button>
              )}
            </div>
            <div className="sdept-grid">
              {SDEPT_MASTER.map((sd) => (
                <label key={sd.code} className="sdept-opt">
                  <input
                    type="checkbox"
                    checked={sdeptCodes.includes(sd.code)}
                    onChange={() => toggleSdept(sd.code)}
                  />
                  <span>{sd.code} {sd.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {role === "admin" && (
          <div className="info" style={{ fontSize: 13 }}>
            บทบาท <b>Admin</b> สามารถเข้าถึงเมนู เกณฑ์การวัด (Review), แจ้งเตือน Email และจัดการผู้ใช้งาน
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button type="button" className="btn" onClick={onCancel} disabled={busy}>ยกเลิก</button>
          <button type="submit" className="btn pri" disabled={busy}>
            {busy ? "กำลังบันทึก..." : isEdit ? "บันทึกการแก้ไข" : "เพิ่มผู้ใช้งาน"}
          </button>
        </div>
      </form>
    </div>
  );
}
