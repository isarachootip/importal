"use client";

import Image from "next/image";
import Link from "next/link";
import React from "react";
import styles from "./sidebar-brand.module.css";

export function SidebarBrand() {
  return (
    <div className={styles.wrap}>
      <Link
        href="/"
        className={styles.card}
        aria-label="Thaiwatsadu Packaging Tracking — งานออกแบบบรรจุภัณฑ์ สินค้า Import"
      >
        <div className={styles.logoBox}>
          <Image
            src="/images/thaiwatsadu-logo.webp"
            alt="Thaiwatsadu"
            width={256}
            height={74}
            priority
            unoptimized
            className={styles.logoImg}
          />
        </div>
        <div className={styles.meta}>
          <div className={styles.titleRow}>
            <span className={styles.badge}>TPT</span>
            <strong className={styles.title}>Packaging Tracking</strong>
          </div>
          <span className={styles.subtitle}>งานออกแบบบรรจุภัณฑ์ สินค้า Import</span>
        </div>
      </Link>
    </div>
  );
}
