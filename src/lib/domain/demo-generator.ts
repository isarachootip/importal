import { DEMO_STEP_PRESETS, SAMPLE_JOB_SPECS, type SampleJobSpec } from "./demo-presets";
import type { JobRecord } from "./job-types";
import { allocateDailyJobNo } from "./job-number";
import { addCalendarDays } from "./working-days";

export function hashString(text: string): number {
  let h = 2166136261;
  for (const ch of String(text)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSampleJob(
  spec: SampleJobSpec,
  index: number,
  today: string,
  jobNoCounters: Map<string, number>
): JobRecord {
  const totalStepDays = spec.steps.reduce((sum, [, gap]) => sum + gap, 0);
  let cursor = addCalendarDays(today, -(totalStepDays + spec.ageDays));
  const piDate = addCalendarDays(cursor, -spec.leadPiDays);
  const jobNo = allocateDailyJobNo(piDate, jobNoCounters);
  const pi = `SUP-${piDate.slice(2, 4)}${piDate.slice(5, 7)}-${String(index + 1).padStart(3, "0")}`;
  const folder = `https://drive.example.com/AW-Packaging/${jobNo}`;

  const job: JobRecord = {
    id: `J${1001 + index}`,
    jobNo,
    pi,
    piDate,
    bu: spec.bu,
    supplier: spec.supplier,
    brand: spec.brand,
    pattern: spec.pattern,
    sdept: spec.sdepts[0]!,
    sdepts: [...spec.sdepts],
    folder,
    folders: [folder],
    items: spec.items,
    license: spec.license,
    packages: [...spec.packages],
    importer: spec.importer,
    designer: spec.designer,
    brief: spec.brief,
    photo: spec.steps.some(([key]) => key === "photo"),
    excludeSlaRemark: spec.excludeSlaRemark ?? null,
    excludeSlaNote: spec.excludeSlaNote ?? null,
    history: [
      {
        sub: "Info Checking",
        d: cursor,
        by: "import",
        act: "แจ้งงานออกแบบ (Create Job)",
        note: "",
        mark: "create",
      },
    ],
    edits: [],
    files: [],
    skus: [],
  };

  for (const [key, gap] of spec.steps) {
    const preset = DEMO_STEP_PRESETS[key];
    cursor = addCalendarDays(cursor, gap);
    job.history.push({
      sub: preset.sub,
      d: cursor,
      by: preset.by,
      act: preset.act,
      note: preset.note ?? "",
      mark: preset.mark,
    });

    if (key === "submitFinal") {
      job.files.push({ name: `FinalAW_${jobNo}.ai`, by: "designer", d: cursor });
    }
    if (key === "sendFactory") {
      job.leadtime = spec.leadtime ?? 45;
      job.poNumber = spec.poNumber ?? `PO-${piDate.slice(0, 4)}-${String(index + 1).padStart(4, "0")}`;
      job.skuFile = `SKU_${jobNo}.xlsx`;
      job.files.push({ name: job.skuFile, by: "import", d: cursor });
    }
    if (key === "releaseSo") {
      job.soNumber = spec.soNumber ?? `SO-${piDate.slice(0, 4)}-${String(index + 1).padStart(4, "0")}`;
      job.soReleasedDate = cursor;
    }
  }

  const finalDate = job.history.find((h) => h.mark === "final")?.d;
  const lastSub = job.history.at(-1)?.sub;
  if (finalDate && (lastSub === "In Production" || lastSub === "Release SO" || lastSub === "Goods Received")) {
    const rr = createRng(hashString(jobNo));
    const grDate = job.history.find((h) => h.mark === "gr")?.d ?? null;
    const skuCount = Math.min(job.items, 12);
    job.skus = Array.from({ length: skuCount }, (_, idx) => {
      const sku = String(1000000 + Math.floor(rr() * 8999999));
      const cand = grDate ? addCalendarDays(grDate, idx % 4) : null;
      return {
        sku,
        created: addCalendarDays(finalDate, -Math.max(5, Math.floor(rr() * 30))),
        gr: grDate ? (idx === 0 ? grDate : cand && cand <= today ? cand : grDate) : null,
      };
    });
  }

  return job;
}

export function generateDemoJobs(today: string, _holidays: ReadonlySet<string>): JobRecord[] {
  const jobNoCounters = new Map<string, number>();
  return SAMPLE_JOB_SPECS.map((spec, index) => buildSampleJob(spec, index, today, jobNoCounters));
}
