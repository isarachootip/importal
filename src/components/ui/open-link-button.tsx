"use client";

import React from "react";
import { toOpenableHttpUrl } from "@/lib/domain/folder-links";

export function OpenLinkButton({
  url,
  label = "เปิดลิงก์",
  ariaLabel,
}: {
  url: string;
  label?: string;
  ariaLabel?: string;
}) {
  const href = toOpenableHttpUrl(url);

  if (!href) {
    return (
      <button
        type="button"
        className="btn sm"
        disabled
        aria-label={ariaLabel ?? label}
        title="กรอกลิงก์ที่ขึ้นต้นด้วย http:// หรือ https:// เพื่อเปิดดู"
        style={{ flexShrink: 0 }}
      >
        {label} ↗
      </button>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="btn sm link-open"
      aria-label={ariaLabel ?? label}
      title={`เปิดในแท็บใหม่: ${href}`}
      style={{ flexShrink: 0 }}
    >
      {label} ↗
    </a>
  );
}
