"use client";

import { useRouter, useSearchParams } from "next/navigation";
import React, { useMemo } from "react";
import { useTracker } from "@/components/context/tracker-context";
import { DashDesignerPart1 } from "@/components/dashboard/dash-designer-part1";
import { DashDesignerPart2 } from "@/components/dashboard/dash-designer-part2";
import {
  DashExcludeSlaSummaryCard,
  ExcludeSlaActiveBanner,
} from "@/components/dashboard/dash-exclude-sla-card";
import { DashImprovementSection } from "@/components/dashboard/dash-improvement-section";
import { DashOverallSection } from "@/components/dashboard/dash-overall-section";
import { GlobalFilterBar } from "@/components/ui/global-filter-bar";
import { computeDesignerDashboard } from "@/lib/domain/dashboard-designer";
import { computeImprovementDashboard } from "@/lib/domain/dashboard-improvement";
import { computeOverallDashboard } from "@/lib/domain/dashboard-overall";
import { computeExcludeSlaSummary, filterJobsByExcludeSla } from "@/lib/domain/exclude-sla";

type DashboardTabKey = "1" | "2" | "3";

const DASHBOARD_TABS: Array<{ key: DashboardTabKey; badge: string; label: string }> = [
  { key: "1", badge: "ส่วนที่ 1", label: "ภาพรวมทุกส่วนงาน" },
  { key: "2", badge: "ส่วนที่ 2", label: "Designer & Photographer" },
  { key: "3", badge: "ส่วนที่ 3", label: "Improvement & SLA" },
];

function parseTabParam(raw: string | null): DashboardTabKey {
  if (raw === "2" || raw === "3") return raw;
  return "1";
}

export function DashboardView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = parseTabParam(searchParams.get("tab"));
  const { jobs, filter, setFilter, dash2Filter, today, holidaySet } = useTracker();

  const handleSelectTab = (next: DashboardTabKey) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", next);
    router.replace(`/dashboard?${params.toString()}`, { scroll: false });
  };

  const baseFilteredJobs = useMemo(
    () =>
      jobs.filter(
        (j) =>
          (!filter.year || j.piDate.slice(0, 4) === filter.year) &&
          (!filter.month || Number(j.piDate.slice(5, 7)) === Number(filter.month)) &&
          (!filter.sdept || j.sdepts.some((x) => String(x) === filter.sdept)) &&
          (!filter.importer || j.importer === filter.importer) &&
          (!filter.designer || j.designer === filter.designer) &&
          (!filter.brand || j.brand === filter.brand)
      ),
    [jobs, filter.year, filter.month, filter.sdept, filter.importer, filter.designer, filter.brand]
  );

  const excludeSummary = useMemo(
    () => computeExcludeSlaSummary(baseFilteredJobs, filter.excludeSlaRemarks),
    [baseFilteredJobs, filter.excludeSlaRemarks]
  );

  const filteredJobs = useMemo(
    () => filterJobsByExcludeSla(baseFilteredJobs, filter.excludeSlaRemarks),
    [baseFilteredJobs, filter.excludeSlaRemarks]
  );

  const overallData = useMemo(
    () => (activeTab === "1" ? computeOverallDashboard(filteredJobs, today, holidaySet) : null),
    [activeTab, filteredJobs, today, holidaySet]
  );

  const designerData = useMemo(
    () => (activeTab === "2" ? computeDesignerDashboard(filteredJobs, today, holidaySet, dash2Filter) : null),
    [activeTab, filteredJobs, today, holidaySet, dash2Filter]
  );

  const improvementData = useMemo(
    () => (activeTab === "3" ? computeImprovementDashboard(filteredJobs, today, holidaySet) : null),
    [activeTab, filteredJobs, today, holidaySet]
  );

  return (
    <>
      <GlobalFilterBar showExcludeSla />

      <div
        role="tablist"
        aria-label="หมวดหมู่ Dashboard"
        className="tabs"
        style={{ marginTop: 14, marginBottom: 4, gap: 8 }}
      >
        {DASHBOARD_TABS.map((t) => {
          const isActive = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`tab${isActive ? " on" : ""}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 14px" }}
              onClick={() => handleSelectTab(t.key)}
            >
              <span
                style={{
                  background: isActive ? "rgba(255,255,255,0.2)" : "var(--navy)",
                  color: "#fff",
                  borderRadius: 5,
                  padding: "1px 7px",
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {t.badge}
              </span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <ExcludeSlaActiveBanner
        selectedRemarks={filter.excludeSlaRemarks}
        excludedCount={excludeSummary.totalExcluded}
        totalBaseCount={baseFilteredJobs.length}
        onClear={() => setFilter((prev) => ({ ...prev, excludeSlaRemarks: [] }))}
      />

      {activeTab === "1" && overallData && (
        <>
          <DashOverallSection data={overallData} />
          <DashExcludeSlaSummaryCard summary={excludeSummary} />
        </>
      )}

      {activeTab === "2" && designerData && (
        <>
          <DashDesignerPart1 data={designerData} />
          <DashDesignerPart2 data={designerData} />
        </>
      )}

      {activeTab === "3" && improvementData && (
        <>
          <DashImprovementSection
            phases={improvementData.phases}
            departments={improvementData.departments}
          />
          <DashExcludeSlaSummaryCard summary={excludeSummary} />
        </>
      )}
    </>
  );
}
