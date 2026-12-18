import type { CSSProperties } from "react";

interface CopoConfig {
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  sway: string;
  soloDesktop?: boolean;
}

const COPOS: CopoConfig[] = [
  { left: "6%", size: 7, duration: "15s", delay: "-2s", opacity: 0.55, sway: "14px" },
  { left: "14%", size: 5, duration: "19s", delay: "-9s", opacity: 0.4, sway: "-12px", soloDesktop: true },
  { left: "22%", size: 8, duration: "16s", delay: "-5s", opacity: 0.5, sway: "18px" },
  { left: "31%", size: 6, duration: "21s", delay: "-13s", opacity: 0.38, sway: "-15px", soloDesktop: true },
  { left: "40%", size: 7, duration: "17s", delay: "-7s", opacity: 0.48, sway: "12px" },
  { left: "49%", size: 5, duration: "22s", delay: "-16s", opacity: 0.35, sway: "-10px", soloDesktop: true },
  { left: "58%", size: 8, duration: "15.5s", delay: "-4s", opacity: 0.52, sway: "16px" },
  { left: "67%", size: 6, duration: "20s", delay: "-11s", opacity: 0.42, sway: "-14px", soloDesktop: true },
  { left: "75%", size: 7, duration: "18s", delay: "-6s", opacity: 0.5, sway: "15px" },
  { left: "84%", size: 5, duration: "23s", delay: "-15s", opacity: 0.36, sway: "-12px", soloDesktop: true },
  { left: "92%", size: 8, duration: "16.5s", delay: "-3s", opacity: 0.54, sway: "-16px" },
  { left: "26%", size: 5, duration: "24s", delay: "-18s", opacity: 0.34, sway: "10px", soloDesktop: true },
  { left: "63%", size: 6, duration: "19.5s", delay: "-10s", opacity: 0.44, sway: "14px" },
  { left: "88%", size: 6, duration: "21.5s", delay: "-14s", opacity: 0.4, sway: "-11px", soloDesktop: true },
];

export default function NieveSutil() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {COPOS.map((copo, indice) => {
        const style = {
          left: copo.left,
          width: `${copo.size}px`,
          height: `${copo.size}px`,
          opacity: copo.opacity,
          animationDuration: copo.duration,
          animationDelay: copo.delay,
          "--sway": copo.sway,
        } as CSSProperties;

        return (
          <span
            key={indice}
            style={style}
            className={`copo-nieve ${copo.soloDesktop ? "hidden sm:block" : ""}`}
          />
        );
      })}
    </div>
  );
}
