"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { useTracker } from "@/components/context/tracker-context";
import { CreateDraftsPanel } from "@/components/forms/create-drafts-panel";
import { JobFormFields } from "@/components/forms/job-form-fields";
import { SlaPreviewCard } from "@/components/forms/sla-preview-card";
import { useCreateJobDrafts } from "@/components/forms/use-create-job-drafts";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { DraftBanner, SaveDraftButton } from "@/components/ui/status-badges";
import { isCreateDraftAuthorizedRole } from "@/lib/domain/create-drafts";
import { resolveAllowedSdepts } from "@/lib/domain/team-access";

export function CreateJobView({ initialDraftKey = null }: { initialDraftKey?: string | null }) {
  const router = useRouter();
  const { session, today, holidaySet, switchSession } = useTracker();
  const {
    accessibleDrafts,
    activeDraftKey,
    activeDraft,
    values,
    setValues,
    busy,
    pendingConfirm,
    setPendingConfirm,
    requestCreateNew,
    requestSelectDraft,
    handleSaveDraft,
    handleDeleteDraft,
    handleSubmit,
  } = useCreateJobDrafts(initialDraftKey);

  if (!isCreateDraftAuthorizedRole(session.role)) {
    return (
      <div className="notice">
        การแจ้งงานใหม่ทำได้โดย <b>Import</b> เท่านั้น{" "}
        <button
          type="button"
          className="btn sm"
          style={{ marginLeft: 8 }}
          onClick={() => void switchSession("import")}
        >
          สลับเป็น Import (Demo)
        </button>
      </div>
    );
  }

  const allowedSdepts = resolveAllowedSdepts({
    email: session.userEmail,
    displayName: session.userDisplayName,
    role: session.role,
    orgLevel: session.orgLevel,
    teamName: session.teamName,
    sdeptCodes: session.sdeptCodes,
    isAdmin: session.isAdmin,
  });

  return (
    <>
      <div
        className="grid create-grid"
        style={{ gridTemplateColumns: "minmax(0, 1fr) 340px", alignItems: "start" }}
      >
        <div className="card">
          <DraftBanner
            draft={activeDraft}
            onCreateNew={requestCreateNew}
            onDelete={() => {
              if (activeDraftKey) void handleDeleteDraft(activeDraftKey);
            }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <h2>ข้อมูลงาน</h2>
            {!activeDraft && (
              <span className="chip neu" style={{ fontSize: 12 }}>
                ฟอร์มงานใหม่
              </span>
            )}
          </div>
          {allowedSdepts !== null && (
            <div className="info" style={{ marginBottom: 14, padding: "10px 14px" }}>
              สร้างงานได้เฉพาะกลุ่มสินค้าที่รับผิดชอบ
              {session.teamName ? <> · ทีม <b>{session.teamName}</b></> : null} ({allowedSdepts.length} Sdept)
            </div>
          )}
          <JobFormFields values={values} today={today} allowedSdepts={allowedSdepts} onChange={setValues} />
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20, flexWrap: "wrap" }}>
            <button type="button" className="btn" onClick={() => router.push("/")}>
              ยกเลิก
            </button>
            <SaveDraftButton onClick={() => void handleSaveDraft()} />
            <button type="button" className="btn pri" disabled={busy} onClick={() => void handleSubmit()}>
              Send · แจ้งงานออกแบบ
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <SlaPreviewCard
            patternId={values.pattern}
            items={values.items}
            license={values.license}
            piDate={values.piDate || today}
            holidays={holidaySet}
          />
          <CreateDraftsPanel
            drafts={accessibleDrafts}
            activeDraftKey={activeDraftKey}
            showOwner={session.role === "admin"}
            busy={busy}
            onSelect={requestSelectDraft}
            onCreateNew={requestCreateNew}
            onDelete={(key) => void handleDeleteDraft(key)}
          />
        </div>
      </div>

      <ConfirmModal
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title ?? ""}
        message={pendingConfirm?.message ?? ""}
        confirmLabel={pendingConfirm?.confirmLabel}
        danger
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          const action = pendingConfirm?.run;
          setPendingConfirm(null);
          action?.();
        }}
      />
    </>
  );
}
