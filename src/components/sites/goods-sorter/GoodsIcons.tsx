"use client"

import React, { memo } from "react";

export interface GoodsCatalogEntry {
  type: string;
  name: string;
}

export const ITEM_CATALOG: GoodsCatalogEntry[] = [
  { type: "soda", name: "Orange Soda" },
  { type: "chips", name: "Crispy Chips" },
  { type: "coffee", name: "For You Coffee" },
  { type: "plant", name: "Potted Plant" },
  { type: "tissues", name: "Tissue Box" },
  { type: "salt", name: "Salt Shaker" },
  { type: "ketchup", name: "Tomato Ketchup" },
  { type: "penguin", name: "Penguin Toy" },
  { type: "beans", name: "Coffee Bag" },
  { type: "jar", name: "Blue Jar" },
];

export const GoodsSvgDefs = memo(function GoodsSvgDefs() {
  return (
    <svg
      width="0"
      height="0"
      className="absolute w-0 h-0 overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="gs-sodaGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="45%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
        <linearGradient id="gs-chipsGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="50%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient id="gs-tissueGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id="gs-saltGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="50%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#7dd3fc" />
        </linearGradient>
        <linearGradient id="gs-ketchupGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="50%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
        <linearGradient id="gs-bagGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fcd34d" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="gs-jarGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="50%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
    </svg>
  );
});

export const GoodsArtwork = memo(function GoodsArtwork({
  type,
  isBackLayer = false,
  className = "w-12 h-14",
}: {
  type: string;
  isBackLayer?: boolean;
  className?: string;
}) {
  const layerClass = isBackLayer ? "opacity-35" : "";
  const combinedClass = `${className} ${layerClass}`.trim();

  switch (type) {
    case "soda":
      return (
        <svg viewBox="0 0 64 80" className={combinedClass} aria-hidden="true">
          {!isBackLayer && (
            <ellipse cx="32" cy="75.5" rx="14" ry="2.8" fill="rgba(0,0,0,0.34)" />
          )}
          <rect x="25" y="4" width="14" height="6" rx="2" fill="#e11d48" />
          <path
            d="M26 10 L38 10 L42 26 C44 34 45 48 43 68 C43 73 39 76 32 76 C25 76 21 73 21 68 C19 48 20 34 22 26 Z"
            fill="url(#gs-sodaGrad)"
          />
          <path
            d="M25 26 C24 38 24 55 25 66"
            stroke="#fed7aa"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.65"
          />
          <rect x="21" y="40" width="22" height="14" rx="3" fill="#fff7ed" opacity="0.92" />
          <text x="32" y="50" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#ea580c">
            Soda
          </text>
        </svg>
      );

    case "chips":
      return (
        <svg viewBox="0 0 64 80" className={combinedClass} aria-hidden="true">
          {!isBackLayer && (
            <ellipse cx="32" cy="75.5" rx="17" ry="3" fill="rgba(0,0,0,0.34)" />
          )}
          <ellipse cx="32" cy="71" rx="16" ry="5" fill="#d97706" />
          <rect x="16" y="16" width="32" height="55" rx="4" fill="url(#gs-chipsGrad)" />
          <ellipse cx="32" cy="16" rx="16" ry="5" fill="#fbbf24" />
          <ellipse cx="32" cy="15" rx="13" ry="3.5" fill="#fde68a" />
          <path d="M24 35 Q32 28 40 35 Q32 41 24 35 Z" fill="#fde047" />
          <path d="M26 42 Q34 36 39 42 Q32 47 26 42 Z" fill="#facc15" />
          <text x="32" y="59" textAnchor="middle" fontSize="8" fontWeight="900" fill="#fef08a">
            CHIPS
          </text>
        </svg>
      );

    case "coffee":
      return (
        <svg viewBox="0 0 64 80" className={combinedClass} aria-hidden="true">
          {!isBackLayer && (
            <ellipse cx="32" cy="75.5" rx="14" ry="2.8" fill="rgba(0,0,0,0.34)" />
          )}
          <path d="M18 22 L46 22 L42 72 C42 75 22 75 22 72 Z" fill="#f5e6d3" />
          <path d="M19 36 L45 36 L43.5 55 L20.5 55 Z" fill="#b45309" />
          <ellipse cx="32" cy="21" rx="16" ry="4.5" fill="#fffbeb" />
          <rect x="20" y="13" width="24" height="7" rx="3" fill="#fef3c7" />
          <rect x="36" y="9" width="6" height="5" rx="1.5" fill="#fde68a" />
          <text x="32" y="44" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#fef3c7">
            FOR
          </text>
          <text x="32" y="51" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#fef3c7">
            YOU
          </text>
        </svg>
      );

    case "plant":
      return (
        <svg viewBox="0 0 64 80" className={combinedClass} aria-hidden="true">
          {!isBackLayer && (
            <ellipse cx="32" cy="75.5" rx="15" ry="2.8" fill="rgba(0,0,0,0.34)" />
          )}
          <path d="M32 42 C24 30 20 14 27 8 C33 14 35 28 32 42 Z" fill="#22c55e" />
          <path d="M31 44 C20 35 12 23 16 14 C23 18 28 30 31 44 Z" fill="#4ade80" />
          <path d="M33 44 C44 35 52 23 48 14 C41 18 36 30 33 44 Z" fill="#16a34a" />
          <path d="M16 42 L48 42 L44 71 C43 75 21 75 20 71 Z" fill="#c27240" />
          <rect x="13" y="38" width="38" height="8" rx="3.5" fill="#d98750" />
          <ellipse cx="32" cy="39" rx="16" ry="2.5" fill="#78350f" opacity="0.4" />
        </svg>
      );

    case "tissues":
      return (
        <svg viewBox="0 0 64 80" className={combinedClass} aria-hidden="true">
          {!isBackLayer && (
            <ellipse cx="32" cy="75" rx="18" ry="2.8" fill="rgba(0,0,0,0.34)" />
          )}
          <path d="M22 30 C16 16 26 10 32 18 C38 8 48 14 42 30 Z" fill="#f8fafc" />
          <path d="M26 30 C25 20 31 16 34 22 C37 16 41 20 38 30 Z" fill="#e2e8f0" />
          <rect x="14" y="28" width="36" height="45" rx="6" fill="url(#gs-tissueGrad)" />
          <ellipse cx="32" cy="32" rx="11" ry="3.5" fill="#0369a1" />
          <path d="M25 29 C23 18 29 14 32 20 C35 14 40 18 39 29 Z" fill="#ffffff" />
          <circle cx="24" cy="48" r="2.5" fill="#bae6fd" opacity="0.6" />
          <circle cx="40" cy="58" r="3" fill="#bae6fd" opacity="0.5" />
        </svg>
      );

    case "salt":
      return (
        <svg viewBox="0 0 64 80" className={combinedClass} aria-hidden="true">
          {!isBackLayer && (
            <ellipse cx="32" cy="74.5" rx="16" ry="2.8" fill="rgba(0,0,0,0.34)" />
          )}
          <path d="M18 30 L46 30 L48 68 C48 73 16 73 16 68 Z" fill="url(#gs-saltGrad)" />
          <ellipse cx="32" cy="24" rx="13" ry="9" fill="#94a3b8" />
          <ellipse cx="32" cy="22" rx="11" ry="6" fill="#cbd5e1" />
          <circle cx="28" cy="20" r="1.2" fill="#334155" />
          <circle cx="32" cy="19" r="1.2" fill="#334155" />
          <circle cx="36" cy="20" r="1.2" fill="#334155" />
          <circle cx="30" cy="23" r="1.2" fill="#334155" />
          <circle cx="34" cy="23" r="1.2" fill="#334155" />
          <rect x="20" y="45" width="24" height="14" rx="3" fill="#ffffff" opacity="0.85" />
          <text x="32" y="55" textAnchor="middle" fontSize="8" fontWeight="900" fill="#0284c7">
            SALT
          </text>
        </svg>
      );

    case "ketchup":
      return (
        <svg viewBox="0 0 64 80" className={combinedClass} aria-hidden="true">
          {!isBackLayer && (
            <ellipse cx="32" cy="75" rx="15" ry="2.8" fill="rgba(0,0,0,0.34)" />
          )}
          <rect x="26" y="7" width="12" height="10" rx="2" fill="#f8fafc" />
          <rect x="24" y="16" width="16" height="5" rx="2" fill="#e2e8f0" />
          <path
            d="M24 21 L40 21 L46 34 L46 70 C46 74 18 74 18 70 L18 34 Z"
            fill="url(#gs-ketchupGrad)"
          />
          <rect x="21" y="38" width="22" height="24" rx="3" fill="#fffbeb" />
          <circle cx="32" cy="54" r="5" fill="#ef4444" />
          <path d="M30 49 L32 47 L34 49" stroke="#16a34a" strokeWidth="1.8" fill="none" />
          <text x="32" y="45" textAnchor="middle" fontSize="4.8" fontWeight="900" fill="#b91c1c">
            TOMATO
          </text>
        </svg>
      );

    case "penguin":
      return (
        <svg viewBox="0 0 64 80" className={combinedClass} aria-hidden="true">
          {!isBackLayer && (
            <ellipse cx="32" cy="74.5" rx="17" ry="2.8" fill="rgba(0,0,0,0.34)" />
          )}
          <ellipse cx="32" cy="50" rx="18" ry="22" fill="#0284c7" />
          <circle cx="32" cy="30" r="15" fill="#0ea5e9" />
          <ellipse cx="32" cy="52" rx="12" ry="16" fill="#f8fafc" />
          <ellipse cx="32" cy="32" rx="11" ry="10" fill="#f8fafc" />
          <circle cx="27" cy="29" r="2.2" fill="#0f172a" />
          <circle cx="37" cy="29" r="2.2" fill="#0f172a" />
          <circle cx="27.7" cy="28.3" r="0.8" fill="#ffffff" />
          <circle cx="37.7" cy="28.3" r="0.8" fill="#ffffff" />
          <path d="M29 33 L35 33 L32 37 Z" fill="#f59e0b" />
          <ellipse cx="22" cy="70" rx="5" ry="3.5" fill="#f59e0b" />
          <ellipse cx="42" cy="70" rx="5" ry="3.5" fill="#f59e0b" />
          <ellipse cx="14" cy="49" rx="4" ry="8" transform="rotate(20 14 49)" fill="#0369a1" />
          <ellipse cx="50" cy="49" rx="4" ry="8" transform="rotate(-20 50 49)" fill="#0369a1" />
        </svg>
      );

    case "beans":
      return (
        <svg viewBox="0 0 64 80" className={combinedClass} aria-hidden="true">
          {!isBackLayer && (
            <ellipse cx="32" cy="75" rx="16" ry="2.8" fill="rgba(0,0,0,0.34)" />
          )}
          <path d="M20 14 L44 14 L42 22 L22 22 Z" fill="#d97706" />
          <path d="M18 22 L46 22 L48 70 C48 74 16 74 16 70 Z" fill="url(#gs-bagGrad)" />
          <rect x="22" y="18" width="20" height="5" rx="2" fill="#92400e" />
          <ellipse cx="32" cy="49" rx="6" ry="8" transform="rotate(-15 32 49)" fill="#78350f" />
          <path d="M30 43 Q33 49 33 55" stroke="#fde68a" strokeWidth="1.5" fill="none" />
        </svg>
      );

    case "jar":
    default:
      return (
        <svg viewBox="0 0 64 80" className={combinedClass} aria-hidden="true">
          {!isBackLayer && (
            <ellipse cx="32" cy="75.5" rx="15" ry="2.8" fill="rgba(0,0,0,0.34)" />
          )}
          <circle cx="32" cy="14" r="5" fill="#f59e0b" />
          <ellipse cx="32" cy="21" rx="11" ry="4" fill="#fbbf24" />
          <path
            d="M22 24 L42 24 L47 40 C49 52 46 68 42 72 C38 75 26 75 22 72 C18 68 15 52 17 40 Z"
            fill="url(#gs-jarGrad)"
          />
          <ellipse cx="32" cy="72" rx="11" ry="3.5" fill="#f59e0b" />
          <path
            d="M23 36 C21 44 21 56 23 64"
            stroke="#bfdbfe"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.65"
          />
        </svg>
      );
  }
});
