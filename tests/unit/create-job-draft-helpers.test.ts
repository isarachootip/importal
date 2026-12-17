import { describe, expect, it, vi } from "vitest";
import {
  buildCreateNewConfirm,
  buildDuplicatePiConfirm,
  buildSwitchDraftConfirm,
} from "@/components/forms/create-job-draft-helpers";
import type { JobRecord } from "@/lib/domain/job-types";

describe("create-job draft confirmation helpers", () => {
  it("builds create-new confirmation mentioning new Job No. allocation", () => {
    const onConfirm = vi.fn();
    const confirm = buildCreateNewConfirm(onConfirm);
    expect(confirm.danger).toBe(true);
    expect(confirm.confirmLabel).toBe("สร้างงานใหม่");
    expect(confirm.message).toContain("Job No.");
    confirm.run();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("builds switch-draft confirmation and invokes callback", () => {
    const onConfirm = vi.fn();
    const confirm = buildSwitchDraftConfirm(onConfirm);
    expect(confirm.danger).toBe(true);
    expect(confirm.confirmLabel).toBe("สลับร่าง");
    confirm.run();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("builds duplicate PI confirmation summarizing up to 3 jobs plus overflow count", () => {
    const mkJob = (jobNo: string) => ({ jobNo }) as JobRecord;
    const onConfirm = vi.fn();
    const confirm = buildDuplicatePiConfirm(
      "PI-2026-001",
      [mkJob("JOB2612170001"), mkJob("JOB2612170002"), mkJob("JOB2612170003"), mkJob("JOB2612170004")],
      onConfirm
    );
    expect(confirm.danger).toBe(false);
    expect(confirm.message).toContain("PI-2026-001");
    expect(confirm.message).toContain("JOB2612170001, JOB2612170002, JOB2612170003");
    expect(confirm.message).toContain("อีก 1 งาน");
    confirm.run();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
