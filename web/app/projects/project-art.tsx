export function ProjectFolder() {
  return (
    <svg className="projectFolder" viewBox="0 0 540 300" aria-hidden="true">
      <defs>
        <pattern
          id="projectDots"
          width="17"
          height="17"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1" fill="#444" />
        </pattern>
        <linearGradient id="folderPaper" x2=".2" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#a6a6a6" />
        </linearGradient>
        <linearGradient id="folderFront" x2=".25" y2="1">
          <stop stopColor="#ff944b" />
          <stop offset=".75" stopColor="#ff5c00" />
          <stop offset="1" stopColor="#ed4900" />
        </linearGradient>
      </defs>
      <rect width="540" height="300" fill="url(#projectDots)" />
      <g stroke="#444" fill="none">
        <path d="M0 150h540M272 0v300" />
        <circle cx="272" cy="150" r="129" />
        <circle cx="272" cy="150" r="110" strokeDasharray="2 7" />
        <path
          d="M135 150h16m-8-8v16m250-8h16m-8-8v16M264 21h16m-16 258h16"
          stroke="#878787"
        />
      </g>
      <g transform="rotate(-8 272 150)">
        <path
          d="M159 221V85q0-10 10-10h61l20 21h111q10 0 10 10v119q0 10-10 10H172q-13 0-13-14"
          fill="#cc4300"
          stroke="#ff8d45"
          strokeWidth="2"
        />
        <g className="folderSheets">
          <g transform="rotate(12 268 182)">
            <rect x="205" y="58" width="158" height="152" rx="7" fill="#999" />
            <rect
              x="210"
              y="50"
              width="158"
              height="152"
              rx="7"
              fill="url(#folderPaper)"
            />
            <path d="M229 68h69m-69 10h108" stroke="#999" strokeWidth="4" />
          </g>
          <g transform="rotate(-5 260 160)">
            <path
              d="M187 206V79q0-6 6-6h122l29 29v104Z"
              fill="url(#folderPaper)"
            />
            <path d="M315 73v29h29" fill="#c7c7c7" />
            <path
              d="M217 94l-11 9 11 9m20-18 11 9-11 9m-7-21-7 24"
              stroke="#202020"
              strokeWidth="3.5"
              fill="none"
            />
            <path d="M205 130h75m-75 11h98" stroke="#aaa" strokeWidth="4" />
          </g>
        </g>
        <path
          d="M160 226l18-77q2-9 12-9h59l20-17h113q10 0 8 10l-21 95q-2 9-12 9H170q-12 0-10-11"
          fill="url(#folderFront)"
          stroke="#ffb17b"
          strokeWidth="1.4"
        />
        <path
          d="M164 230l184-25 18 23q-2 7-10 7H170Z"
          fill="#e94500"
          opacity=".42"
        />
        <path d="M315 194h27m-24-9h27" stroke="#a73300" strokeWidth="3" />
      </g>
      <path
        className="flightPath"
        d="M14 210C130 302 198 236 118 220S97 314 299 258Q484 205 452 80"
        fill="none"
        stroke="#ff772a"
        strokeWidth="1.8"
        strokeDasharray="5 6"
      />
      <g transform="translate(416 17) rotate(-11 32 32)">
        <path d="M0 27 64 4 40 65 26 41Z" fill="#ff5c00" />
        <path d="M0 27 64 4 22 35Z" fill="#ffaa73" />
        <path d="M22 35 64 4 26 41 18 52Z" fill="#c43f00" />
      </g>
    </svg>
  );
}
