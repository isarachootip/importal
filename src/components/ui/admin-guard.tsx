"use client";

import Link from "next/link";
import React from "react";
import { useTracker } from "@/components/context/tracker-context";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { session } = useTracker();

  if (session.role !== "admin") {
    return (
      <div className="card" style={{ display: "grid", gap: 12 }}>
        <h2>จำกัดสิทธิ์เฉพาะบทบาท Admin</h2>
        <div className="notice">
          หน้านี้เปิดให้เข้าใช้งานเฉพาะบทบาท <b>Admin</b> เท่านั้น · ปัจจุบันคุณกำลังใช้งานในบทบาท{" "}
          <b>{session.roleName}</b> ({session.userDisplayName})
        </div>
        <div>
          <Link href="/" className="btn pri">
            กลับหน้างานของฉัน
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
