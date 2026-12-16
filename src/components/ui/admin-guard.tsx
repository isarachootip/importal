"use client";

import Link from "next/link";
import React from "react";
import { useTracker } from "@/components/context/tracker-context";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { session } = useTracker();

  if (!session.isAdmin) {
    return (
      <div className="card" style={{ display: "grid", gap: 12 }}>
        <h2>จำกัดสิทธิ์เฉพาะผู้ดูแลระบบ (Admin)</h2>
        <div className="notice">
          บัญชีปัจจุบัน <b>{session.userDisplayName}</b> ({session.userEmail}) ไม่มีสิทธิ์ Admin สำหรับเข้าใช้งานหน้านี้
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
