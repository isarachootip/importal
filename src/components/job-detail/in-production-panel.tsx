"use client";

import React from "react";
import { DraftBanner } from "@/components/ui/status-badges";
import { ROLES_META } from "@/lib/domain/aw-constants";
import type { TrackerRoleKey } from "@/lib/domain/directory-import-design";
import type { DraftData, JobRecord } from "@/lib/domain/job-types";
import { ActionFactoryAndGrView } from "./action-factory-form";
import { ActionReleaseSoForm } from "./action-release-so-form";

export function InProductionActionPanel({
  job,
  today,
  holidays,
  draftKey,
  activeDraft,
  busy,
  role,
  roleName,
  showToast,
  onSaveDraft,
  onDeleteDraft,
  onSwitchRole,
  onSubmitReleaseSo,
  onTriggerGrSync,
  onUpdateExcludeSla,
}: {
  job: JobRecord;
  today: string;
  holidays: ReadonlySet<string>;
  draftKey: string;
  activeDraft: DraftData | undefined;
  busy: boolean;
  role: string;
  roleName: string;
  showToast: (msg: string) => void;
  onSaveDraft: (values: Record<string, string | boolean>, fileNames: string[]) => void;
  onDeleteDraft: () => void;
  onSwitchRole: (role: TrackerRoleKey) => void;
  onSubmitReleaseSo: (payload: {
    soNumber: string;
    soReleasedDate: string;
    linkUrl: string;
    files: File[];
    note: string;
  }) => Promise<void>;
  onTriggerGrSync: () => void;
  onUpdateExcludeSla: (payload: { excludeSlaRemark: string | null; excludeSlaNote: string }) => Promise<void>;
}) {
  const canReleaseSo = role === "import" || role === "admin";
  return (
    <>
      <ActionFactoryAndGrView
        job={job}
        mode="In Production"
        today={today}
        holidays={holidays}
        draft={activeDraft}
        busy={busy}
        canEditExcludeSla={canReleaseSo}
        showToast={showToast}
        onSaveDraft={onSaveDraft}
        onSubmitFactory={() => {}}
        onTriggerGrSync={onTriggerGrSync}
        onUpdateExcludeSla={onUpdateExcludeSla}
      />
      {canReleaseSo ? (
        <>
          <div style={{ marginTop: 14 }}>
            <DraftBanner draft={activeDraft} onDelete={onDeleteDraft} />
          </div>
          <ActionReleaseSoForm
            key={draftKey}
            job={job}
            today={today}
            draft={activeDraft}
            busy={busy}
            onSaveDraft={onSaveDraft}
            onSubmitReleaseSo={(p) => void onSubmitReleaseSo(p)}
          />
        </>
      ) : (
        <div style={{ marginTop: 14 }}>
          <div className="notice">
            งานนี้อยู่ระหว่างผลิต · รอ <b>Import</b> กด <b>Release SO (ปล่อยตู้)</b> · คุณกำลังใช้งานในบทบาท {roleName}
          </div>
          <div style={{ marginTop: 10 }}>
            <button type="button" className="btn sm" onClick={() => onSwitchRole("import")}>
              สลับเป็น {ROLES_META.import.name} (Demo)
            </button>
          </div>
        </div>
      )}
      <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px dashed var(--line)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <span className="hint">กรณีสินค้าเข้าคลังแล้วโดยระบบยิง API ก่อนกดปล่อยตู้:</span>
        <button type="button" className="btn sm" disabled={busy} onClick={onTriggerGrSync}>
          จำลองเรียก API Goods Received (Demo)
        </button>
      </div>
    </>
  );
}
