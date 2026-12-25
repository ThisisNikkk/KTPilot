import type { ReactNode } from "react";
import { Brand } from "./brand";
import "@fontsource-variable/host-grotesk";
import "./entry.css";

export function EntryShell({
  title,
  detail,
  children,
}: {
  title: ReactNode;
  detail: string;
  children: ReactNode;
}) {
  return (
    <main className="entryShell">
      <div className="flight">
        <Brand className="flightBrand" />
        <div className="introCopy">
          <h1>{title}</h1>
          <p>{detail}</p>
        </div>
        <svg viewBox="0 0 620 330" aria-hidden="true">
          <defs>
            <pattern
              id="points"
              width="19"
              height="19"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="1" fill="#484848" />
            </pattern>
            <linearGradient id="wing" x2=".92" y2="1">
              <stop stopColor="#ffbf80" />
              <stop offset=".62" stopColor="#ff7220" />
              <stop offset="1" stopColor="#f54a00" />
            </linearGradient>
          </defs>
          <rect width="620" height="330" fill="url(#points)" />
          <g fill="none" stroke="#505050">
            <circle cx="409" cy="148" r="127" />
            <circle cx="409" cy="148" r="102" strokeDasharray="2 8" />
            <path d="M0 148H620M409 0V330M398 21h22M409 10v22M525 148h22M536 137v22" />
          </g>
          <path
            d="M-20 222C120 202 235 326 250 228C262 149 118 177 150 249C185 329 323 235 401 150"
            fill="none"
            stroke="#ff732d"
            strokeWidth="2.2"
            strokeDasharray="6 7"
            className="trail"
          />
          <g className="glider">
            <path d="M290 135 518 46 338 168Z" fill="#ffae75" />
            <path d="M338 168 518 46 356 193 330 227Z" fill="#b53506" />
            <path d="M330 227 356 193 382 205Z" fill="#7f2302" />
            <path d="M356 193 518 46 431 269Z" fill="url(#wing)" />
            <path
              d="M290 135 518 46 356 193"
              stroke="#ffd9b0"
              strokeWidth="1.4"
              fill="none"
            />
          </g>
        </svg>
      </div>
      <div className="entryBody">{children}</div>
    </main>
  );
}
