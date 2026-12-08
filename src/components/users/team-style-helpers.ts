import type React from "react";

export const ROLE_LABELS: Record<string, string> = {
  import: "Import",
  mdsg: "MDSG",
  designer: "Designer",
  photographer: "Photographer",
  evp: "EVP MDSG",
  mgmt: "ผู้บริหาร",
};

interface TeamPalette {
  leadBg: string;
  leadText: string;
  memberBg: string;
  border: string;
  badgeBg: string;
  badgeText: string;
  label: string;
}

const TEAM_PALETTES: Record<string, TeamPalette> = {
  blue: {
    leadBg: "#38BDF8",
    leadText: "#0C4A6E",
    memberBg: "#EFF8FF",
    border: "#7DD3FC",
    badgeBg: "#E0F2FE",
    badgeText: "#0369A1",
    label: "ทีมสีฟ้า",
  },
  orange: {
    leadBg: "#F4A261",
    leadText: "#431407",
    memberBg: "#FFF7ED",
    border: "#FDBA74",
    badgeBg: "#FFEDD5",
    badgeText: "#9A3412",
    label: "ทีมสีส้ม",
  },
  green: {
    leadBg: "#6EE787",
    leadText: "#052E16",
    memberBg: "#F0FDF4",
    border: "#86EFAC",
    badgeBg: "#DCFCE7",
    badgeText: "#166534",
    label: "ทีมสีเขียว",
  },
};

export function getTeamRowStyle(
  teamColor?: string | null,
  isTeamLead?: boolean,
  isActive?: boolean
): React.CSSProperties {
  if (isActive === false) {
    return { opacity: 0.55, background: "#F8FAFC" };
  }
  const palette = teamColor ? TEAM_PALETTES[teamColor] : undefined;
  if (!palette) return {};
  if (isTeamLead) {
    return {
      background: palette.leadBg,
      color: palette.leadText,
      fontWeight: 600,
    };
  }
  return {
    background: palette.memberBg,
  };
}

export function getTeamBadgeStyle(teamColor?: string | null, isTeamLead?: boolean): React.CSSProperties {
  const palette = teamColor ? TEAM_PALETTES[teamColor] : undefined;
  if (!palette) return {};
  return {
    background: isTeamLead ? "#1F3A5F" : palette.badgeBg,
    color: isTeamLead ? "#FFFFFF" : palette.badgeText,
    border: `1px solid ${isTeamLead ? "#1F3A5F" : palette.border}`,
    borderRadius: 999,
    padding: "2px 8px",
    fontSize: 11,
    fontWeight: 600,
    display: "inline-block",
    whiteSpace: "nowrap",
  };
}
