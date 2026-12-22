"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import styles from "./multi-select-checkbox.module.css";

interface MultiSelectCheckboxProps {
  ariaLabel: string;
  options: readonly string[];
  selected: readonly string[];
  emptyLabel: string;
  clearLabel?: string;
  applyLabel?: string;
  onChange: (next: string[]) => void;
}

function buildTriggerText(selected: readonly string[], emptyLabel: string): string {
  if (selected.length === 0) return emptyLabel;
  if (selected.length === 1) return selected[0]!;
  return `ยกเว้น ${selected.length} เหตุผล`;
}

export function MultiSelectCheckbox({
  ariaLabel,
  options,
  selected,
  emptyLabel,
  clearLabel = "ล้างตัวเลือก",
  applyLabel = "ตกลง",
  onChange,
}: MultiSelectCheckboxProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(() => [...selected]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) {
      setDraft([...selected]);
    }
  }, [open, selected]);

  useEffect(() => {
    if (!open) return;

    function handleMouseDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function toggleOption(opt: string) {
    setDraft((prev) =>
      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt]
    );
  }

  function handleApply() {
    onChange(options.filter((opt) => draft.includes(opt)));
    setOpen(false);
  }

  const triggerText = buildTriggerText(selected, emptyLabel);
  const triggerTitle = selected.length > 0 ? `ยกเว้นรายการ: ${selected.join(", ")}` : emptyLabel;

  return (
    <div ref={containerRef} className={styles.wrap}>
      <button
        type="button"
        className={`${styles.trigger}${selected.length > 0 ? ` ${styles.triggerActive}` : ""}`}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={popoverId}
        aria-haspopup="listbox"
        title={triggerTitle}
        onClick={() => {
          if (!open) setDraft([...selected]);
          setOpen((prev) => !prev);
        }}
      >
        {triggerText}
      </button>

      {open && (
        <div id={popoverId} className={styles.popover} role="dialog" aria-label={ariaLabel}>
          <div className={styles.list}>
            {options.map((opt) => {
              const checked = draft.includes(opt);
              return (
                <label key={opt} className={styles.option}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOption(opt)}
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
          <div className={styles.footer}>
            <button
              type="button"
              className="btn sm"
              onClick={() => setDraft([])}
            >
              {clearLabel}
            </button>
            <button
              type="button"
              className="btn pri sm"
              onClick={handleApply}
            >
              {applyLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
