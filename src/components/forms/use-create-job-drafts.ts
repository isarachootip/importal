"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTracker } from "@/components/context/tracker-context";
import {
  buildInitialFormValues, deserializeFormDraft, type JobFormValues,
  serializeFormDraft, validateAndBuildApiPayload,
} from "@/components/forms/job-form-fields";
import {
  areSerializedDraftsEqual, createNewDraftKey, listAccessibleCreateDrafts,
} from "@/lib/domain/create-drafts";
import type { DraftData, JobRecord, OutboxMail } from "@/lib/domain/job-types";

export interface PendingDraftConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  run: () => void;
}

function buildValuesForDraft(today: string, draft: DraftData | undefined): JobFormValues {
  const base = buildInitialFormValues(today);
  return draft ? deserializeFormDraft(draft.v, base) : base;
}

export function useCreateJobDrafts(initialDraftKey: string | null) {
  const router = useRouter();
  const {
    session, staff, jobs, today, drafts,
    saveDraftRemote, deleteDraftRemote, upsertJobState, showToast,
  } = useTracker();

  const accessibleDrafts = useMemo(
    () => listAccessibleCreateDrafts(drafts, session, staff),
    [drafts, session, staff]
  );
  const initialMatch =
    initialDraftKey && accessibleDrafts.some((d) => d.key === initialDraftKey) ? initialDraftKey : null;

  const [activeDraftKey, setActiveDraftKey] = useState<string | null>(initialMatch);
  const [values, setValues] = useState<JobFormValues>(() =>
    buildValuesForDraft(today, initialMatch ? drafts[initialMatch] : undefined)
  );
  const [baseline, setBaseline] = useState<Record<string, string | boolean>>(() =>
    serializeFormDraft(buildValuesForDraft(today, initialMatch ? drafts[initialMatch] : undefined))
  );
  const [busy, setBusy] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingDraftConfirm | null>(null);

  const syncedUrlKeyRef = useRef<string | null>(initialDraftKey);
  const actorKey = `${session.role}:${session.userEmail}`;
  const prevActorRef = useRef(actorKey);

  useEffect(() => {
    const urlChanged = syncedUrlKeyRef.current !== initialDraftKey;
    const actorChanged = prevActorRef.current !== actorKey;
    if (!urlChanged && !actorChanged) return;
    syncedUrlKeyRef.current = initialDraftKey;
    prevActorRef.current = actorKey;

    const targetKey =
      initialDraftKey && accessibleDrafts.some((d) => d.key === initialDraftKey) ? initialDraftKey : null;
    const nextValues = buildValuesForDraft(today, targetKey ? drafts[targetKey] : undefined);
    setActiveDraftKey(targetKey);
    setValues(nextValues);
    setBaseline(serializeFormDraft(nextValues));
  }, [initialDraftKey, actorKey, accessibleDrafts, drafts, today]);

  const activeDraft = activeDraftKey ? drafts[activeDraftKey] : undefined;
  const isDirty = !areSerializedDraftsEqual(serializeFormDraft(values), baseline);

  function loadFormState(key: string | null, draft?: DraftData) {
    const nextValues = buildValuesForDraft(today, draft);
    setActiveDraftKey(key);
    setValues(nextValues);
    setBaseline(serializeFormDraft(nextValues));
    syncedUrlKeyRef.current = key;
    router.replace(key ? `/create?draft=${encodeURIComponent(key)}` : "/create", { scroll: false });
  }

  function requestCreateNew() {
    if (!activeDraftKey && !isDirty) {
      showToast("พร้อมกรอกงานใหม่แล้ว");
      return;
    }
    if (isDirty) {
      setPendingConfirm({
        title: "มีการแก้ไขที่ยังไม่ได้บันทึก",
        message: "หากเริ่มสร้างงานใหม่ ข้อมูลที่แก้ไขค้างไว้ในฟอร์มปัจจุบันจะหายไป ต้องการเริ่มฟอร์มใหม่หรือไม่?",
        confirmLabel: "เริ่มฟอร์มใหม่",
        danger: true,
        run: () => loadFormState(null),
      });
      return;
    }
    loadFormState(null);
  }

  function requestSelectDraft(key: string) {
    const target = drafts[key];
    if (!target || key === activeDraftKey) return;
    if (isDirty) {
      setPendingConfirm({
        title: "มีการแก้ไขที่ยังไม่ได้บันทึก",
        message: "หากสลับไปเปิดแบบร่างอื่น ข้อมูลที่แก้ไขค้างไว้ในฟอร์มปัจจุบันจะหายไป ต้องการดำเนินการต่อหรือไม่?",
        confirmLabel: "สลับร่าง",
        danger: true,
        run: () => loadFormState(key, target),
      });
      return;
    }
    loadFormState(key, target);
  }

  async function handleSaveDraft() {
    const targetKey = activeDraftKey ?? createNewDraftKey();
    const serialized = serializeFormDraft(values);
    setBusy(true);
    try {
      await saveDraftRemote(targetKey, serialized);
      setActiveDraftKey(targetKey);
      setBaseline(serialized);
      if (syncedUrlKeyRef.current !== targetKey) {
        syncedUrlKeyRef.current = targetKey;
        router.replace(`/create?draft=${encodeURIComponent(targetKey)}`, { scroll: false });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "บันทึกร่างไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteDraft(key: string) {
    setBusy(true);
    try {
      await deleteDraftRemote(key);
      if (key === activeDraftKey) loadFormState(null);
      showToast("ลบร่างแล้ว");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "ลบร่างไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function executeSubmit(payload: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          ...(activeDraftKey ? { draftKey: activeDraftKey } : {}),
        }),
      });
      const json = (await res.json()) as { job?: JobRecord; mail?: OutboxMail | null; error?: string };
      if (!res.ok || !json.job) throw new Error(json.error ?? "แจ้งงานไม่สำเร็จ");
      upsertJobState(json.job, json.mail, activeDraftKey);
      showToast(`ยืนยันงาน ${json.job.jobNo} (PI: ${json.job.pi}) แล้ว · รอ Designer ตรวจข้อมูลภายใน 2 วันทำงาน`);
      router.push(`/jobs/${json.job.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit() {
    const checked = validateAndBuildApiPayload(values);
    if ("err" in checked) {
      showToast(checked.err ?? "ข้อมูลไม่ครบถ้วน");
      return;
    }
    const normPi = checked.data.pi.trim().toLowerCase();
    const dupJobs = jobs.filter((j) => j.pi.trim().toLowerCase() === normPi);
    if (dupJobs.length > 0) {
      const refList = dupJobs.slice(0, 3).map((j) => j.jobNo).join(", ");
      setPendingConfirm({
        title: "พบเลขที่ PI ซ้ำกับงานที่มีอยู่แล้ว",
        message: `เลขที่ PI "${checked.data.pi}" ถูกใช้แล้วในงาน ${refList}${dupJobs.length > 3 ? ` และอีก ${dupJobs.length - 3} งาน` : ""} · ต้องการยืนยันส่งงานใหม่ภายใต้เลขที่ PI นี้หรือไม่?`,
        confirmLabel: "ยืนยันส่งงานด้วย PI นี้",
        danger: false,
        run: () => void executeSubmit(checked.data),
      });
      return;
    }
    await executeSubmit(checked.data);
  }

  return {
    accessibleDrafts, activeDraftKey, activeDraft, values, setValues,
    busy, pendingConfirm, setPendingConfirm,
    requestCreateNew, requestSelectDraft, handleSaveDraft, handleDeleteDraft, handleSubmit,
  };
}
