"use client";

import { usePathname } from "next/navigation";
import React from "react";
import { useTracker } from "@/components/context/tracker-context";
import { ROLES_META } from "@/lib/domain/aw-constants";
import type { TrackerRoleKey } from "@/lib/domain/directory-import-design";
import { formatUniqueUserLabel } from "@/lib/domain/team-access";

const PAGE_TITLES: Record<string, string> = {
  "/": "งานของฉัน",
  "/jobs": "รายการงานทั้งหมด",
  "/create": "แจ้งงานออกแบบ Packaging",
  "/dashboard": "Dashboard",
  "/workflow": "Workflow & SLA",
  "/rules": "เกณฑ์การวัด (Review)",
  "/notifications": "แจ้งเตือนทางอีเมล",
  "/users": "จัดการผู้ใช้งาน",
  "/login": "เลือกบัญชีพนักงาน (@chg.co.th)",
};

export function TrackerTopbar() {
  const pathname = usePathname();
  const { session, staff, switchSession } = useTracker();

  const title = pathname.startsWith("/jobs/")
    ? "รายละเอียดงาน"
    : (PAGE_TITLES[pathname] ?? "Thaiwatsadu Packaging Tracking");

  const activeStaff = staff.filter((s) => s.isActive);
  const roleStaff = activeStaff.filter((s) => s.role === session.role);

  return (
    <header className="top">
      <div>
        <h1>{title}</h1>
      </div>

      <div className="role">
        <div className="av">{session.initials}</div>
        <label htmlFor="roleSel">บทบาท</label>
        <select
          id="roleSel"
          value={session.role}
          onChange={(e) => void switchSession(e.target.value as TrackerRoleKey)}
        >
          {(Object.entries(ROLES_META) as Array<[TrackerRoleKey, (typeof ROLES_META)[TrackerRoleKey]]>).map(
            ([k, v]) => (
              <option key={k} value={k}>
                {v.name}
              </option>
            )
          )}
        </select>

        {roleStaff.length > 1 && (
          <select
            aria-label="เลือกชื่อผู้ใช้งาน"
            value={session.userEmail.toLowerCase()}
            onChange={(e) => {
              const picked = roleStaff.find((u) => u.email.toLowerCase() === e.target.value);
              if (picked) {
                void switchSession(session.role, formatUniqueUserLabel(picked, activeStaff), picked.email);
              }
            }}
            style={{ fontWeight: 500, maxWidth: 220 }}
          >
            {roleStaff.map((u) => (
              <option key={u.id} value={u.email.toLowerCase()}>
                {formatUniqueUserLabel(u, activeStaff)}
              </option>
            ))}
          </select>
        )}
      </div>
    </header>
  );
}
