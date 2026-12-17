import { useState } from "react";
import { LOGO_EMBLEM_SRC } from "@/utils/constants";

/**
 * Displays the official StudySprint blue-and-gold illustrated logo cleanly
 * with aspect ratio and transparency preserved, plus a styled SVG fallback.
 * Never renders two official logo variants on the same screen.
 */
export function BrandLogo({ className = "wp-logo-emblem" }: { className?: string }) {
  const [failed, setFailed] = useState(false);

  if (!failed) {
    return (
      <img
        src={LOGO_EMBLEM_SRC}
        alt="StudySprint logo"
        className={className}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="StudySprint logo"
    >
      <defs>
        <linearGradient id="wpCapBlue" x1="12" y1="36" x2="64" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#32A8FF" />
          <stop offset="100%" stopColor="#084BB8" />
        </linearGradient>
        <linearGradient id="wpWingGold" x1="48" y1="14" x2="108" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE14D" />
          <stop offset="100%" stopColor="#E08B00" />
        </linearGradient>
      </defs>
      <path d="M56 44C44 33 28 27 16 25c14-2 31 3 43 17z" fill="url(#wpWingGold)" />
      <path d="M64 46C55 31 41 21 29 18c15-1 30 7 39 24z" fill="url(#wpWingGold)" />
      <path d="M71 54C68 37 59 22 47 13c15 2 27 15 30 35z" fill="url(#wpWingGold)" />
      <path d="M62 88C75 63 86 38 87 18c13-1 18 10 12 24-7 17-22 33-37 46z" fill="url(#wpWingGold)" />
      <path d="M39 39 14 54l11 6v8h28v-8l8-4.4v12a2.5 2.5 0 0 0 5 0V54L39 39Z" fill="url(#wpCapBlue)" />
      <path d="M25 68h28c1 14 7 25 14 33l-28 14-28-14c7-8 13-19 14-33Z" fill="url(#wpCapBlue)" />
      <circle cx="39" cy="91" r="6" fill="#FFFFFF" />
      <rect x="37.5" y="96" width="3" height="19" fill="#FFFFFF" />
    </svg>
  );
}
