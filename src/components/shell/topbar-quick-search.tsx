"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTracker } from "@/components/context/tracker-context";
import { sdeptLabel } from "@/lib/domain/aw-constants";
import {
  isDraftOwner,
  listAccessibleCreateDrafts,
  matchesDraftSearch,
  summarizeCreateDraft,
} from "@/lib/domain/create-drafts";
import { resolveSubDrafts } from "@/lib/domain/folder-links";
import { curStatus } from "@/lib/domain/sla-engine";

export function TopbarQuickSearch() {
  const router = useRouter();
  const { drafts, jobs, session, staff } = useTracker();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const accessibleDrafts = useMemo(
    () => listAccessibleCreateDrafts(drafts, session, staff),
    [drafts, session, staff]
  );

  const trimmed = query.trim();
  const matchedDrafts = useMemo(() => {
    if (!trimmed) return accessibleDrafts.slice(0, 5);
    return accessibleDrafts.filter((d) => matchesDraftSearch(d, trimmed)).slice(0, 6);
  }, [accessibleDrafts, trimmed]);

  const matchedJobs = useMemo(() => {
    if (!trimmed) return [];
    const q = trimmed.toLowerCase();
    return jobs
      .filter((j) => {
        const subs = resolveSubDrafts(j.folder, j.folders, j.subDrafts);
        const hay = [
          j.jobNo,
          j.pi,
          j.poNumber ?? "",
          j.soNumber ?? "",
          j.brand,
          j.supplier,
          j.importer,
          j.designer,
          ...j.sdepts.map((c) => `${c} ${sdeptLabel(c)}`),
          ...subs.flatMap((s) => [s.label, s.note]),
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [jobs, trimmed]);

  const showDropdown = open && (Boolean(trimmed) || accessibleDrafts.length > 0);
  const hasAnyResult = matchedDrafts.length > 0 || matchedJobs.length > 0;

  function goTo(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <div ref={wrapRef} className="top-search">
      <div className="top-search-box">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          type="search"
          aria-label="สืบค้นฉบับร่างและงานออกแบบ"
          placeholder="สืบค้น Job No., เลขที่ PI, แบรนด์, Supplier, ร่างย่อย..."
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
        />
        {query && (
          <button
            type="button"
            className="top-search-clear"
            aria-label="ล้างคำค้นหา"
            onClick={() => setQuery("")}
          >
            ×
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="top-search-drop" role="listbox" aria-label="ผลการสืบค้น">
          {!hasAnyResult ? (
            <div className="top-search-empty">ไม่พบฉบับร่างหรืองานที่ตรงกับ &ldquo;{trimmed}&rdquo;</div>
          ) : (
            <>
              {matchedDrafts.length > 0 && (
                <div className="top-search-sec">
                  <div className="top-search-sec-hd">
                    📝 ฉบับร่าง ({matchedDrafts.length}
                    {!trimmed && accessibleDrafts.length > matchedDrafts.length
                      ? ` จาก ${accessibleDrafts.length}`
                      : ""}
                    )
                  </div>
                  {matchedDrafts.map((d) => {
                    const s = summarizeCreateDraft(d);
                    const foreign = !isDraftOwner(d, session);
                    return (
                      <button
                        key={d.key}
                        type="button"
                        className="top-search-item"
                        onClick={() => goTo(`/create?draft=${encodeURIComponent(d.key)}`)}
                      >
                        <div className="top-search-row">
                          <b>{s.title}</b>
                          {s.hasPi && <span className="chip neu">PI: {s.pi}</span>}
                          {s.subDrafts.length > 0 && (
                            <span className="chip ok">{s.subDrafts.length} ร่างย่อย</span>
                          )}
                          {foreign && <span className="chip bad">ของ {s.ownerLabel}</span>}
                        </div>
                        <div className="hint">{s.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {matchedJobs.length > 0 && (
                <div className="top-search-sec">
                  <div className="top-search-sec-hd">📦 งานที่ส่งแล้ว ({matchedJobs.length})</div>
                  {matchedJobs.map((j) => (
                    <button
                      key={j.id}
                      type="button"
                      className="top-search-item"
                      onClick={() => goTo(`/jobs/${j.id}`)}
                    >
                      <div className="top-search-row">
                        <b>{j.pi}</b>
                        <span className="chip neu">{j.jobNo}</span>
                        <span className="hint">{curStatus(j)}</span>
                      </div>
                      <div className="hint">
                        {j.brand} · {j.supplier} · Import: {j.importer}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
