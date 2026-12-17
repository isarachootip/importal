"use client";

import React from "react";
import { useTracker } from "@/components/context/tracker-context";
import { ROLES_META } from "@/lib/domain/aw-constants";
import type { TrackerRoleKey } from "@/lib/domain/directory-import-design";
import { formatUniqueUserLabel } from "@/lib/domain/team-access";

export function SidebarRoleSwitcher() {
  const { session, staff, switchSession } = useTracker();

  const activeStaff = staff.filter((s) => s.isActive);
  const roleStaff = activeStaff.filter((s) => s.role === session.role);

  return (
    <div className="side-sim" aria-label="จำลองบทบาท">
      <div className="side-sim-head">
        <span className="side-sim-av">{session.initials}</span>
        <span>จำลองบทบาท</span>
      </div>

      <label htmlFor="roleSel" className="side-sim-lbl">
        บทบาท
      </label>
      <select
        id="roleSel"
        className="side-sim-sel"
        value={session.role}
        onChange={(e) => void switchSession(e.target.value as TrackerRoleKey)}
      >
        {(
          Object.entries(ROLES_META) as Array<[TrackerRoleKey, (typeof ROLES_META)[TrackerRoleKey]]>
        ).map(([k, v]) => (
          <option key={k} value={k}>
            {v.name}
          </option>
        ))}
      </select>

      {roleStaff.length > 1 && (
        <>
          <label htmlFor="roleUserSel" className="side-sim-lbl">
            ผู้ใช้งาน
          </label>
          <select
            id="roleUserSel"
            aria-label="เลือกชื่อผู้ใช้งาน"
            className="side-sim-sel"
            value={session.userEmail.toLowerCase()}
            onChange={(e) => {
              const picked = roleStaff.find((u) => u.email.toLowerCase() === e.target.value);
              if (picked) {
                void switchSession(
                  session.role,
                  formatUniqueUserLabel(picked, activeStaff),
                  picked.email
                );
              }
            }}
          >
            {roleStaff.map((u) => (
              <option key={u.id} value={u.email.toLowerCase()}>
                {formatUniqueUserLabel(u, activeStaff)}
              </option>
            ))}
          </select>
        </>
      )}
    </div>
  );
}
