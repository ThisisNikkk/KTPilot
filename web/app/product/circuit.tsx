import { BookOpen, GitBranch, MessagesSquare, Terminal } from "lucide-react";

const ports = [
  [149, 100, GitBranch, "Repository"],
  [491, 100, MessagesSquare, "Questions"],
  [149, 371, BookOpen, "Decisions"],
  [491, 371, Terminal, "AI agents"],
] as const;

export function Circuit() {
  return (
    <svg
      className="productCircuit"
      viewBox="0 0 640 478"
      role="img"
      aria-label="KTPilot connects the repository, developer questions, published decisions and AI agents."
      fill="none"
      strokeLinejoin="round"
    >
      <defs>
        <pattern
          id="productDots"
          width="24"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1" fill="#535353" />
          <circle cx="14" cy="8" r="1" fill="#535353" />
        </pattern>
        <linearGradient id="portFace" x2="0" y2="1">
          <stop stopColor="#373737" />
          <stop offset="1" stopColor="#1b1b1b" />
        </linearGradient>
        <linearGradient id="coreFace" x2="0" y2="1">
          <stop stopColor="#ff913b" />
          <stop offset="1" stopColor="#ff5600" />
        </linearGradient>
      </defs>
      <path d="M4 239 320 10 636 239 320 468Z" fill="url(#productDots)" />
      {ports.map(([x, y, Icon, label], i) => {
        const left = x < 320,
          top = y < 235;
        const dx = left ? 1 : -1,
          dy = top ? 1 : -1;
        return (
          <g key={label}>
            {[-1, 0, 1].map((j) => {
              const path = `M${x + j * 16} ${y}v${dy * (43 - j * 6)}l${dx * 171} ${dy * 90}`;
              return (
                <g key={j}>
                  <path
                    d={path}
                    stroke={j === 0 ? "#955028" : "#545454"}
                    strokeWidth="2"
                  />
                  <path
                    className="productPulse"
                    d={path}
                    stroke={j === 0 ? "#ff7327" : "#ffb88a"}
                    strokeWidth={j === 0 ? 4 : 2}
                    pathLength="100"
                    strokeLinecap="round"
                    strokeDasharray="16 116"
                    style={{
                      animationDelay: i * -0.75 + j * 0.15 + "s",
                      animationDirection:
                        i === 0 || i === 2 ? "normal" : "reverse",
                    }}
                  />
                </g>
              );
            })}
            <g transform={`translate(${x} ${y})`}>
              <path
                d="M-76-4V11L0 51L76 11V-4"
                fill="#151515"
                stroke="#717171"
              />
              <path
                d="M-76-4L0-44L76-4L0 36Z"
                fill="url(#portFace)"
                stroke="#aaa"
              />
              <path d="M-76 4L0 44L76 4" stroke="#454545" />
              <path d="M-55 15l18 9" stroke="#ff7729" strokeWidth="3" />
              <Icon
                color="white"
                x={-21}
                y={-26}
                size={42}
                strokeWidth={1.7}
                transform="matrix(.92 .48 -.92 .48 -4 -2)"
              />
              <text fill="#eee" y={top ? -64 : 86} textAnchor="middle">
                {label}
              </text>
            </g>
          </g>
        );
      })}
      <g transform="translate(320 236)">
        <path
          d="M-132 2L0-68L132 2V28L0 98L-132 28Z"
          fill="#171717"
          stroke="#777"
        />
        <path d="M-132 14L0 84L132 14" stroke="#ff6814" strokeWidth="3" />
        <g className="productCore">
          <path d="M-121-14V9L0 73L121 9V-14" fill="#b73b00" stroke="#ff9a62" />
          <path d="M0 49V73L121 9V-14" fill="#8c3007" />
          <path
            d="M-121-14L0-78L121-14L0 50Z"
            fill="url(#coreFace)"
            stroke="#ffb480"
            strokeWidth="2"
          />
          <path d="M-65-21L64-50L5 23L-7-4Z" fill="white" />
          <path d="M-7-4L64-50L-22-10Z" fill="#ffc697" />
          <path d="M-22-10L-21 8L-7-4Z" fill="#9d3200" />
        </g>
      </g>
    </svg>
  );
}
