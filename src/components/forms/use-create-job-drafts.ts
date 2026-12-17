"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTracker } from "@/components/context/tracker-context";
import {
  buildCreateNewConfirm,
  buildDuplicatePiConfirm,
  buildSwitchDraftConfirm,
  type PendingDraftConfirm,
  submitCreateJobRequest,
} from "@/components/forms/create-job-draft-helpers";
import {
  buildInitialFormValues,
  deserializeFormDraft,
  type JobFormValues,
  serializeFormDraft,
  validateAndBuildApiPayload,
} from "@/components/forms/job-form-fields";
import {
  areSerializedDraftsEqual,
  createNewDraftKey,
  listAccessibleCreateDrafts,
} from "@/lib/domain/create-drafts";
import type { DraftData } from "@/lib/domain/job-types";

export type { PendingDraftConfirm } from "@/components/forms/create-job-draft-helpers";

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

  const prevUrlKeyRef = useRef<string | null>(initialDraftKey);
  const pendingUrlKeyRef = useRef<string | null | undefined>(undefined);
  const actorKey = `${session.role}:${session.userEmail}`;
  const prevActorRef = useRef(actorKey);

  useEffect(() => {
    const urlChanged = prevUrlKeyRef.current !== initialDraftKey;
    const actorChanged = prevActorRef.current !== actorKey;
    if (!urlChanged && !actorChanged) return;
    prevUrlKeyRef.current = initialDraftKey;
    prevActorRef.current = actorKey;
    if (urlChanged && !actorChanged && pendingUrlKeyRef.current === initialDraftKey) {
      pendingUrlKeyRef.current = undefined;
      return;
    }
    pendingUrlKeyRef.current = undefined;
    const targetKey =
      initialDraftKey && accessibleDrafts.some((d) => d.key === initialDraftKey) ? initialDraftKey : null;
    const nextValues = buildValuesForDraft(today, targetKey ? drafts[targetKey] : undefined);
    setActiveDraftKey(targetKey);
    setValues(nextValues);
    setBaseline(serializeFormDraft(nextValues));
  }, [initialDraftKey, actorKey, accessibleDrafts, drafts, today]);

  const activeDraft = activeDraftKey ? drafts[activeDraftKey] : undefined;
  const isDirty = !areSerializedDraftsEqual(serializeFormDraft(values), baseline);

  function syncUrlToDraft(key: string | null) {
    pendingUrlKeyRef.current = key;
    router.replace(key ? `/create?draft=${encodeURIComponent(key)}` : "/create", { scroll: false });
  }

  function loadFormState(key: string | null, draft?: DraftData) {
    const nextValues = buildValuesForDraft(today, draft);
    setActiveDraftKey(key);
    setValues(nextValues);
    setBaseline(serializeFormDraft(nextValues));
    syncUrlToDraft(key);
  }

  async function executeCreateNew() {
    const targetKey = createNewDraftKey();
    const freshValues = buildInitialFormValues(today);
    const serialized = serializeFormDraft(freshValues);
    setBusy(true);
    try {
      const created = await saveDraftRemote(targetKey, serialized);
      const nextValues = deserializeFormDraft(created.v, freshValues);
      setActiveDraftKey(targetKey);
      setValues(nextValues);
      setBaseline(serialized);
      syncUrlToDraft(targetKey);
      showToast(`สร้างงานใหม่${created.jobNo ? ` ${created.jobNo}` : ""} แล้ว · พร้อมกรอกข้อมูล`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "สร้างงานใหม่ไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  function requestCreateNew() {
    if (busy) return;
    if (isDirty) {
      setPendingConfirm(buildCreateNewConfirm(() => void executeCreateNew()));
      return;
    }
    void executeCreateNew();
  }

  function requestSelectDraft(key: string) {
    const target = drafts[key];
    if (!target || key === activeDraftKey) return;
    if (isDirty) {
      setPendingConfirm(buildSwitchDraftConfirm(() => loadFormState(key, target)));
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
      if (activeDraftKey !== targetKey) syncUrlToDraft(targetKey);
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
      const { job, mail } = await submitCreateJobRequest(payload, activeDraftKey);
      upsertJobState(job, mail, activeDraftKey);
      showToast(`ยืนยันงาน ${job.jobNo} (PI: ${job.pi}) แล้ว · รอ Designer ตรวจข้อมูลภายใน 2 วันทำงาน`);
      router.push(`/jobs/${job.id}`);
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
      setPendingConfirm(buildDuplicatePiConfirm(checked.data.pi, dupJobs, () => void executeSubmit(checked.data)));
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
