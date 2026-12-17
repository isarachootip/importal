"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import { useTracker } from "@/components/context/tracker-context";
import { SUB_MAP } from "@/lib/domain/aw-constants";
import { curSub } from "@/lib/domain/sla-engine";
import { fmtThaiDate } from "@/lib/domain/working-days";
import { SidebarRoleSwitcher } from "./sidebar-role-switcher";

const NAV_ITEMS = [
  {
    href: "/",
    key: "tasks",
    label: "งานของฉัน",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 11l3 3 8-8" />
        <path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" />
      </svg>
    ),
  },
  {
    href: "/jobs",
    key: "jobs",
    label: "รายการงานทั้งหมด",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
      </svg>
    ),
  },
  {
    href: "/create",
    key: "create",
    label: "แจ้งงานออกแบบใหม่",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v8M8 12h8" />
      </svg>
    ),
  },
  {
    href: "/dashboard",
    key: "dash",
    label: "Dashboard",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </svg>
    ),
  },
  {
    href: "/workflow",
    key: "flow",
    label: "Workflow & SLA",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="7" height="6" rx="1" />
        <rect x="14" y="15" width="7" height="6" rx="1" />
        <path d="M6.5 9v4a2 2 0 0 0 2 2H14" />
      </svg>
    ),
  },
  {
    href: "/rules",
    key: "rules",
    label: "เกณฑ์การวัด (Review)",
    adminOnly: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
        <rect x="9" y="3" width="6" height="4" rx="1" />
        <path d="M9 12h6M9 16h4" />
      </svg>
    ),
  },
  {
    href: "/notifications",
    key: "notif",
    label: "แจ้งเตือน Email",
    adminOnly: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 7l9 6 9-6" />
      </svg>
    ),
  },
  {
    href: "/users",
    key: "users",
    label: "จัดการผู้ใช้งาน",
    adminOnly: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
];

export function TrackerSidebar() {
  const pathname = usePathname();
  const { jobs, session, outbox, today, resetDemoRemote } = useTracker();

  const myTaskCount = jobs.filter((j) => SUB_MAP[curSub(j)].roles.includes(session.role)).length;

  return (
    <aside className="side">
      <div className="brand">
        <div className="brand-top">
          <span className="brand-badge">TPT</span>
          <b>Thaiwatsadu Packaging Tracking</b>
        </div>
        <span>งานออกแบบบรรจุภัณฑ์ สินค้า Import</span>
      </div>

      {NAV_ITEMS.filter((item) => !("adminOnly" in item && item.adminOnly) || session.role === "admin").map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const count =
          item.key === "tasks" ? myTaskCount : item.key === "notif" ? outbox.length : 0;

        return (
          <Link key={item.key} href={item.href} className={`nav${active ? " on" : ""}`}>
            {item.icon}
            <span>{item.label}</span>
            {count > 0 && <span className="cnt">{count}</span>}
          </Link>
        );
      })}

      <SidebarRoleSwitcher />

      <div className="foot">
        <div>
          ผู้ใช้งาน: <b>{session.userDisplayName}</b>
          {session.role === "admin" && (
            <span
              style={{
                marginLeft: 6,
                background: "rgba(255,255,255,.2)",
                borderRadius: 4,
                padding: "1px 6px",
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              Admin
            </span>
          )}
        </div>
        <div style={{ opacity: 0.8 }}>{session.userEmail}</div>
        <div style={{ marginTop: 4 }}>วันที่ปัจจุบัน: {fmtThaiDate(today)}</div>
        <Link
          href="/login"
          style={{
            display: "block",
            textAlign: "center",
            border: "1px solid rgba(255,255,255,.35)",
            color: "#fff",
            borderRadius: 6,
            padding: "6px 10px",
            fontSize: 12,
            marginTop: 8,
            textDecoration: "none",
          }}
        >
          สลับบัญชีพนักงาน (@chg.co.th)
        </Link>
        <button type="button" onClick={() => void resetDemoRemote()}>
          รีเซ็ตข้อมูล Demo
        </button>
      </div>
    </aside>
  );
}
