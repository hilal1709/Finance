"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

const LordIcon = dynamic(() => import("@lordicon/react").then((mod) => mod.LordIcon), { ssr: false });

// Simple strokes keep controls legible before the player loads and when motion is off.
const paths = {
  home: "M3 10 12 3l9 7v10H15v-7H9v7H3Z",
  tasks: "M5 3h14v18H5Z M8 8h8M8 12h8M8 16h5",
  asset: "M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  analytics: "M3 3v18h18M8 16v-4m5 4V7m5 9V3",
  file: "M5 3h9l5 5v13H5ZM14 3v6h5",
  people: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 5 0 0 1 16 0v2Z",
  bell: "M4 17h16l-2-4V9a6 6 0 0 0-12 0v4ZM10 20q2 3 4 0",
  settings: "M12 2l3 3 4 1 1 4 2 2-2 3-1 4-4 1-3 2-3-2-4-1-1-4-2-3 2-2 1-4 4-1ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  success: "M4 12l5 5L20 6",
  add: "M12 4v16M4 12h16",
  arrow: "M3 12h17m-7-7 7 7-7 7",
  "chevron-down": "M5 9l7 7 7-7",
  "chevron-left": "M15 5l-7 7 7 7",
  "chevron-right": "M9 5l7 7-7 7",
  close: "M5 5l14 14M5 19 19 5",
  menu: "M3 5h18M3 12h18M3 19h18",
  filter: "M3 4h18l-7 9v6l-4 2v-8Z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5",
  warning: "M12 3 2 21h20ZM12 10v4M12 17v.25",
  upload: "M3 15v5h18v-5M12 15V3M6 9l6-6 6 6",
  download: "M3 16v4h18v-4M12 3v12M6 9l6 6 6-6",
};

type IconName = keyof typeof paths;
const animated = new Set<IconName>(["home", "tasks", "asset", "analytics", "file", "people", "settings", "bell", "success"]);

function AnimatedIcon({ name, onReady, onError }: { name: IconName; onReady: () => void; onError: () => void }) {
  return (
    <LordIcon src={`/lordicon/${name}.json`} currentColor loading="lazy"
      stroke={["tasks", "asset", "analytics"].includes(name) ? "bold" : "regular"}
      target={name === "success" ? undefined : "a, button, label"}
      trigger={name === "success" ? "in" : "hover"}
      onReady={onReady} onError={onError}
    />
  );
}

export function Icon({ name, size = 18, className, slot }: {
  name: IconName;
  size?: number;
  className?: string;
  slot?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const [loadedName, setLoadedName] = useState<IconName | null>(null);
  const ready = !reduced && loadedName === name;
  return (
    <span className={cn("ui-icon", className)} data-icon={name} data-slot={slot} data-ready={ready || undefined}
      style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
        strokeLinecap="round" strokeLinejoin="round" focusable="false">
        <path d={paths[name]} />
      </svg>
      {!reduced && animated.has(name) && <AnimatedIcon name={name} onReady={() => setLoadedName(name)} onError={() => setLoadedName(null)} />}
    </span>
  );
}

export function IconCredit() {
  return <a className="icon-credit" href="https://lordicon.com/" target="_blank" rel="noopener noreferrer">Animated icons by Lordicon.com</a>;
}
