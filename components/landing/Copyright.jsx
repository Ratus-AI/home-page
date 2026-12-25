"use client";

import { useSyncExternalStore } from "react";

const START_YEAR = 2026;

function subscribe(onChange) {
  window.addEventListener("focus", onChange);
  return () => window.removeEventListener("focus", onChange);
}

export default function Copyright() {
  // 静态页保留首发年份，浏览器加载和切回页面时按本地年份更新。
  const year = useSyncExternalStore(
    subscribe,
    () => new Date().getFullYear(),
    () => START_YEAR,
  );
  const years = year > START_YEAR ? `${START_YEAR}–${year}` : START_YEAR;
  return `© ${years} Ratus`;
}
