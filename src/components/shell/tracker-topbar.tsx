"use client";

import { usePathname } from "next/navigation";
import React from "react";
import { TopbarQuickSearch } from "./topbar-quick-search";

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

  const title = pathname.startsWith("/jobs/")
    ? "รายละเอียดงาน"
    : (PAGE_TITLES[pathname] ?? "Thaiwatsadu Packaging Tracking");

  return (
    <header className="top">
      <div>
        <h1>{title}</h1>
      </div>
      <TopbarQuickSearch />
    </header>
  );
}
