import type { TrackerRoleKey } from "@/lib/domain/directory-import-design";

export interface TrackerSession {
  userId?: string;
  role: TrackerRoleKey;
  roleName: string;
  initials: string;
  userDisplayName: string;
  nickname: string;
  userEmail: string;
  orgLevel: string;
  teamName: string | null;
  sdeptCodes: number[];
  isAdmin: boolean;
}
