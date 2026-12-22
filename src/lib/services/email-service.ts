import { prisma } from "@/lib/db/prisma";
import { getEnv } from "@/lib/env";
import { sdeptLabel, SUB_MAP, type SubStatus } from "@/lib/domain/aw-constants";
import {
  getFallbackDirectoryUsers,
  resolveEventRecipientsFromStaff,
  type DirectoryUserRecord,
} from "@/lib/domain/email-recipients";
import { formatJobRef } from "@/lib/domain/job-number";
import type { JobRecord, OutboxMail } from "@/lib/domain/job-types";
import { NOTIF_DEFS } from "@/lib/domain/rules-metadata";
import { briefLabelTh, curStatus, curSub, jobPattern, lastNoteEntry, stageStart } from "@/lib/domain/sla-engine";
import { addWorkingDays, fmtThaiDate } from "@/lib/domain/working-days";
import { renderAwEmailHtml, sendEmail } from "@/lib/mail/mailer";

async function loadLiveDirectoryUsers(): Promise<DirectoryUserRecord[]> {
  try {
    const rows = await prisma.user.findMany();
    if (rows.length === 0) return getFallbackDirectoryUsers();
    return rows.map((u) => ({
      email: u.email,
      fullName: u.fullName,
      displayName: u.displayName,
      nickname: u.nickname ?? u.displayName,
      role: u.role.toLowerCase(),
      orgLevel: u.orgLevel,
      teamName: u.teamName,
      productGroup: u.productGroup,
      sdeptCodes: u.sdeptCodes,
      isActive: u.isActive,
      isAdmin: u.isAdmin,
    }));
  } catch {
    return getFallbackDirectoryUsers();
  }
}

function computeDueForEvent(j: JobRecord, key: string, today: string, holidays: ReadonlySet<string>): string | null {
  if (key === "_create") return addWorkingDays(today, 2, holidays);
  if (key === "MDSG Review") return addWorkingDays(stageStart(j), 2, holidays);
  if (key === "In Production") return addWorkingDays(today, j.leadtime ?? 55, holidays);
  const subDef = SUB_MAP[key as SubStatus];
  if (subDef && subDef.sla != null) return addWorkingDays(today, subDef.sla, holidays);
  return null;
}

export function buildMailData(
  j: JobRecord,
  key: string,
  today: string,
  holidays: ReadonlySet<string>,
  mode = "ทันที",
  staffList: DirectoryUserRecord[] = getFallbackDirectoryUsers()
): Omit<OutboxMail, "id"> | null {
  const def = NOTIF_DEFS.find((x) => x.key === key);
  if (!def) return null;
  const rec = resolveEventRecipientsFromStaff(j, key, staffList);
  const fyi = def.todo.startsWith("แจ้งให้ทราบ");
  const due = fyi ? null : computeDueForEvent(j, key, today, holidays);
  const fb = lastNoteEntry(j);
  const p = jobPattern(j);
  const sdeptsStr = j.sdepts.map(sdeptLabel).join(" / ");
  const shortTodo = def.todo.split(/ [(·]/)[0] ?? def.todo;

  const ref = formatJobRef(j.jobNo, j.pi);

  return {
    t: today,
    key,
    jid: j.id,
    jobNo: j.jobNo,
    pi: j.pi,
    to: rec.to,
    toEmails: rec.toEmails,
    cc: rec.cc,
    ccEmails: rec.ccEmails,
    subj: `[TPT] ${ref} · ${fyi ? def.whenLabel : `รอคุณ: ${shortTodo}`}${due ? ` (ครบกำหนด ${fmtThaiDate(due)})` : ""}`,
    head: def.whenLabel,
    todo: def.todo,
    due,
    info: [
      ["Job No.", j.jobNo],
      ["PI Number", j.pi],
      ["House Brand", j.brand],
      ["Pattern", p.name],
      ["Sdept", sdeptsStr],
      ["Items", `${j.items} items`],
      ["ประชุม Brief", briefLabelTh(j.brief)],
      ["Supplier", j.supplier],
      ...(j.soNumber ? [["SO Number", j.soNumber] as [string, string]] : []),
      ...(j.soReleasedDate ? [["วันที่ปล่อยตู้ (Release SO)", fmtThaiDate(j.soReleasedDate)] as [string, string]] : []),
      ["Status", `${curStatus(j)} › ${curSub(j)}`],
    ],
    note: fb && ["Revising", "EVP Revising", "Info Incomplete", "Cancelled"].includes(key) ? fb.note : "",
    mode,
  };
}

export async function dispatchJobNotification(
  j: JobRecord,
  key: string,
  today: string,
  holidays: ReadonlySet<string>
): Promise<OutboxMail | null> {
  const setting = await prisma.notificationSetting.findUnique({ where: { eventKey: key } });
  const def = NOTIF_DEFS.find((x) => x.key === key);
  const mode = setting?.mode ?? def?.defaultMode ?? "ทันที";
  if (mode === "ปิด") return null;

  const staffList = await loadLiveDirectoryUsers();
  const data = buildMailData(j, key, today, holidays, mode, staffList);
  if (!data) return null;

  let smtpDelivered = false;
  if (mode === "ทันที" && data.toEmails.length > 0) {
    const baseUrl = getEnv().APP_BASE_URL;
    const jobRef = formatJobRef(j.jobNo, j.pi);
    const html = renderAwEmailHtml({
      toDisplay: data.to,
      ccDisplay: data.cc,
      subject: data.subj,
      sentDateFmt: fmtThaiDate(data.t),
      mode: data.mode,
      headText: data.head,
      jobRef,
      todoText: data.todo,
      dueFmt: data.due ? fmtThaiDate(data.due) : null,
      infoRows: data.info,
      note: data.note,
      jobUrl: `${baseUrl}/jobs/${encodeURIComponent(j.id)}`,
    });
    smtpDelivered = await sendEmail({
      to: data.toEmails,
      cc: data.ccEmails,
      subject: data.subj,
      html,
      text: `${data.head} · ${jobRef} · ${data.todo}`,
    });
  }

  const saved = await prisma.emailOutbox.create({
    data: {
      sentDate: data.t,
      eventKey: data.key,
      jobId: data.jid,
      jobNo: data.jobNo,
      piNumber: data.pi,
      toList: data.to,
      toEmails: data.toEmails,
      ccList: data.cc,
      ccEmails: data.ccEmails,
      subject: data.subj,
      headText: data.head,
      todoText: data.todo,
      dueDate: data.due,
      infoRows: data.info,
      note: data.note,
      mode: data.mode,
      smtpDelivered,
    },
  });

  return { ...data, id: saved.id, smtpDelivered };
}
