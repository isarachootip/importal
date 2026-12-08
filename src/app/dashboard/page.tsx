import React, { Suspense } from "react";
import { DashboardView } from "@/components/views/dashboard-view";

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="card" style={{ padding: 20 }}>กำลังโหลด Dashboard...</div>}>
      <DashboardView />
    </Suspense>
  );
}
