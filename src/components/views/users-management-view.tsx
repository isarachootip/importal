"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTracker } from "@/components/context/tracker-context";
import type { StaffClientEntry } from "@/components/context/tracker-context-types";
import { AdminGuard } from "@/components/ui/admin-guard";
import { UserFormPanel } from "@/components/users/user-form-panel";
import { UserRolePanel } from "@/components/users/user-role-panel";
import { UsersTable } from "@/components/users/users-table";

type RoleTab = "import" | "mdsg" | "designer" | "admin" | "other" | "all";
type ActivePanel =
  | { mode: "list" }
  | { mode: "create" }
  | { mode: "edit"; user: StaffClientEntry }
  | { mode: "role"; user: StaffClientEntry };

const ROLE_TABS: Array<{ key: RoleTab; label: string }> = [
  { key: "import", label: "Import" },
  { key: "mdsg", label: "MDSG" },
  { key: "designer", label: "Designer" },
  { key: "admin", label: "Admin" },
  { key: "other", label: "อื่นๆ" },
  { key: "all", label: "ทั้งหมด" },
];

export function UsersManagementView() {
  const { staff, showToast, refreshStaffRemote } = useTracker();
  const [users, setUsers] = useState<StaffClientEntry[]>(staff);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<RoleTab>("import");
  const [query, setQuery] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [panel, setPanel] = useState<ActivePanel>({ mode: "list" });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users?includeInactive=true", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { users?: StaffClientEntry[] };
        if (data.users) setUsers(data.users);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (!showInactive && !u.isActive) return false;
      if (tab === "import" && u.role !== "import") return false;
      if (tab === "mdsg" && u.role !== "mdsg") return false;
      if (tab === "designer" && u.role !== "designer") return false;
      if (tab === "admin" && u.role !== "admin") return false;
      if (tab === "other" && ["import", "mdsg", "designer", "admin"].includes(u.role)) return false;
      if (!q) return true;
      return [u.fullName, u.nickname, u.displayName, u.email, u.teamName ?? "", u.productGroup ?? "", u.jobTitle]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [users, tab, query, showInactive]);

  const handleSaved = async () => {
    await Promise.all([loadUsers(), refreshStaffRemote()]);
    showToast("บันทึกข้อมูลผู้ใช้งานเรียบร้อยแล้ว");
  };

  const handleToggleActive = async (u: StaffClientEntry) => {
    const res = await fetch(`/api/users/${encodeURIComponent(u.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(data.error ?? "อัปเดตสถานะไม่สำเร็จ");
      return;
    }
    await handleSaved();
  };

  const handleDelete = async (u: StaffClientEntry) => {
    if (!window.confirm(`ยืนยันลบ/ปิดการใช้งาน ${u.nickname || u.displayName} (${u.email})?`)) return;
    const res = await fetch(`/api/users/${encodeURIComponent(u.id)}`, { method: "DELETE" });
    const data = (await res.json()) as { mode?: string; error?: string };
    if (!res.ok) {
      showToast(data.error ?? "ลบผู้ใช้งานไม่สำเร็จ");
      return;
    }
    await Promise.all([loadUsers(), refreshStaffRemote()]);
    showToast(
      data.mode === "deleted"
        ? `ลบ ${u.nickname || u.displayName} ออกจากระบบแล้ว`
        : `ปิดการใช้งาน ${u.nickname || u.displayName} แล้ว (มีงานเก่าอ้างอิงอยู่)`
    );
  };

  return (
    <AdminGuard>
      {panel.mode === "create" || panel.mode === "edit" ? (
        <UserFormPanel
          initial={panel.mode === "edit" ? panel.user : null}
          onCancel={() => setPanel({ mode: "list" })}
          onSaved={handleSaved}
        />
      ) : panel.mode === "role" ? (
        <UserRolePanel
          user={panel.user}
          onCancel={() => setPanel({ mode: "list" })}
          onSaved={handleSaved}
        />
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          <div className="card" style={{ padding: "14px 16px", display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div className="tabs" style={{ margin: 0 }}>
                {ROLE_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={`tab${tab === t.key ? " on" : ""}`}
                    onClick={() => setTab(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button type="button" className="btn pri" onClick={() => setPanel({ mode: "create" })}>
                + เพิ่มผู้ใช้งาน
              </button>
            </div>

            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาชื่อ, ชื่อเล่น, อีเมล, ทีม หรือ Product Group..."
                style={{ flex: "1 1 260px", maxWidth: 460 }}
              />
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
                <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
                แสดงบัญชีที่ปิดใช้งาน
              </label>
              <span className="hint" style={{ marginLeft: "auto" }}>
                แสดง {filtered.length} รายการ
              </span>
            </div>
          </div>

          <UsersTable
            users={filtered}
            loading={loading}
            onEdit={(u) => setPanel({ mode: "edit", user: u })}
            onSetRole={(u) => setPanel({ mode: "role", user: u })}
            onToggleActive={(u) => void handleToggleActive(u)}
            onDelete={(u) => void handleDelete(u)}
          />
        </div>
      )}
    </AdminGuard>
  );
}
