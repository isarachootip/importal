"use client";

import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { useTracker } from "@/components/context/tracker-context";
import { ROLES_META } from "@/lib/domain/aw-constants";
import type { TrackerRoleKey } from "@/lib/domain/directory-import-design";
import { formatUniqueUserLabel, isAllSdeptImportTeam } from "@/lib/domain/team-access";

const ROLE_ORDER: TrackerRoleKey[] = ["import", "designer", "mdsg", "evp", "photographer", "mgmt", "admin"];

export function LoginDirectoryView() {
  const router = useRouter();
  const { staff, session, switchSession, showToast } = useTracker();
  const [roleTab, setRoleTab] = useState<TrackerRoleKey>(session.role);
  const [q, setQ] = useState("");

  const activeStaff = staff.filter((s) => s.isActive);
  const list = activeStaff.filter(
    (s) =>
      s.role === roleTab &&
      (!q.trim() ||
        (s.nickname + s.fullName + s.email + s.jobTitle + (s.teamName ?? "") + s.sdeptCodes.join(","))
          .toLowerCase()
          .includes(q.trim().toLowerCase()))
  );

  async function selectUser(role: TrackerRoleKey, label: string, email: string) {
    await switchSession(role, label, email);
    showToast(`เข้าใช้งานในชื่อ ${label} (${ROLES_META[role].name})`);
    router.push("/");
  }

  return (
    <div className="card">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-between", marginBottom: 14 }}>
        <div className="tabs">
          {ROLE_ORDER.map((r) => (
            <button
              key={r}
              type="button"
              className={`tab${roleTab === r ? " on" : ""}`}
              onClick={() => setRoleTab(r)}
            >
              {ROLES_META[r].name} ({activeStaff.filter((s) => s.role === r).length})
            </button>
          ))}
        </div>
        <input
          placeholder="ค้นหาชื่อ / อีเมล / ทีม / รหัส Sdept…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ border: "1px solid #C9D2DE", borderRadius: 8, padding: "7px 12px", minWidth: 260 }}
        />
      </div>

      <div className="scroll">
        <table className="tbl sm">
          <thead>
            <tr>
              <th>ชื่อ-นามสกุล</th>
              <th>ชื่อเล่น</th>
              <th>Email</th>
              <th>ระดับ</th>
              <th>สิทธิ์</th>
              <th>ทีม / ตำแหน่ง</th>
              <th>Sdept ที่ดูแล</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((u) => {
              const isCurrent = session.userEmail.toLowerCase() === u.email.toLowerCase() && session.role === roleTab;
              const uniqueLabel = formatUniqueUserLabel(u, activeStaff);
              return (
                <tr key={u.id}>
                  <td><b>{u.fullName}</b></td>
                  <td className="nw">{u.nickname || u.displayName}</td>
                  <td style={{ fontFamily: "monospace" }}>{u.email}</td>
                  <td className="nw"><span className="chip neu">{u.orgLevel}</span></td>
                  <td className="nw">{u.role === "admin" ? <span className="chip ok">Admin</span> : "User"}</td>
                  <td className="hint">{u.teamName || u.jobTitle || "–"}</td>
                  <td className="hint">
                    {u.sdeptCodes.length > 0
                      ? u.sdeptCodes.join(", ")
                      : isAllSdeptImportTeam(u.teamName)
                        ? "All Sdept"
                        : "–"}
                  </td>
                  <td className="r">
                    <button
                      type="button"
                      className={`btn sm${isCurrent ? "" : " pri"}`}
                      disabled={isCurrent}
                      onClick={() => void selectUser(roleTab, uniqueLabel, u.email)}
                    >
                      {isCurrent ? "กำลังใช้งาน" : "เลือกใช้บัญชีนี้"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
