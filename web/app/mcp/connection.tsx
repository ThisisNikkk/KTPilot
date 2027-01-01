const cable =
  "M130 173L66 205Q18 230 66 255L185 317Q226 338 269 316L371 264Q415 241 459 264L513 292";

function Keycap({ pilot = false }: { pilot?: boolean }) {
  return (
    <g
      transform={pilot ? "translate(462 327)" : "translate(168 118)"}
      strokeLinejoin="round"
    >
      <path
        d="M-143 12L0-63L143 12V47L0 122L-143 47Z"
        fill="#090909"
        stroke="#575757"
      />
      <path
        d="M-143 12L0 87L143 12V35L0 110L-143 35Z"
        fill={pilot ? "#9f3100" : "#292929"}
        stroke={pilot ? "#ff8546" : "#676767"}
      />
      <path d="M0 87V110" stroke={pilot ? "#ff8644" : "#888"} />
      <path
        d="M-143 12L0-63L143 12L0 87Z"
        fill={pilot ? "#ba3900" : "#111"}
        stroke={pilot ? "#ff993f" : "#888"}
      />
      <path
        d="M-126-17L0-82L126-17L133 10L0 79L-133 10Z"
        fill={pilot ? "#df4700" : "#393939"}
        stroke={pilot ? "#ff8644" : "#888"}
      />
      <path d="M0 49V79L133 10L126-17Z" fill={pilot ? "#b33900" : "#202020"} />
      <path
        d="M-126-17L0-83L126-17L0 49Z"
        fill={pilot ? "#ff6412" : "#232323"}
        stroke={pilot ? "#ffb784" : "#aaa"}
        strokeWidth="2"
      />
      {pilot ? (
        <>
          <path d="M-65-24L69-53L6 22L-7-5Z" fill="white" />
          <path d="M-7-5L69-53L-25-11Z" fill="#ffb589" />
          <path d="M-25-11L-22 7L-7-5Z" fill="#923100" />
        </>
      ) : (
        <path
          d="M-18-47L-9-17L-65-22M-18 1L28 0"
          fill="none"
          stroke="white"
          strokeWidth="9"
          strokeLinecap="round"
          transform="rotate(19) translate(0 4)"
        />
      )}
      <path
        d="M35 47l36-19"
        stroke={pilot ? "white" : "#ff7726"}
        strokeWidth="5"
        strokeLinecap="round"
      />
    </g>
  );
}

export function Connection() {
  return (
    <svg
      className="mcpArt"
      viewBox="0 0 640 484"
      role="img"
      aria-label="A coding agent sends a read-only request to KTPilot and receives published decisions with sources."
      fill="none"
    >
      <defs>
        <pattern
          id="mcpGrid"
          width="44"
          height="22"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 11L22 0L44 11L22 22Z" stroke="#313131" strokeWidth=".7" />
        </pattern>
        <radialGradient id="mcpFade">
          <stop offset=".5" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="mcpMask">
          <rect width="640" height="484" fill="url(#mcpFade)" />
        </mask>
      </defs>
      <rect
        width="640"
        height="484"
        fill="url(#mcpGrid)"
        mask="url(#mcpMask)"
      />
      <g strokeLinecap="round">
        <path
          d={cable}
          stroke="#060606"
          strokeWidth="25"
          transform="translate(0 7)"
        />
        <path d={cable} stroke="#bd4005" strokeWidth="19" />
        <path
          d={cable}
          stroke="#ff650b"
          strokeWidth="15"
          transform="translate(0 -2)"
        />
        <path
          d={cable}
          stroke="#ff9e68"
          strokeWidth="2"
          transform="translate(0 -6)"
        />
        <path
          d={cable}
          className="mcpTraffic"
          strokeWidth="7"
          stroke="#fff"
          strokeDasharray="7 104"
          pathLength="100"
        />
      </g>
      <Keycap />
      <Keycap pilot />
      <g stroke="#999" strokeWidth="1.5">
        <path d="M268 93H374L411 56H550" />
        <circle cx="268" cy="93" r="4" fill="#fff" />
        <path d="M394 342H320L252 410H71" stroke="#ff7c33" />
        <circle cx="394" cy="342" r="4" fill="#fff" stroke="none" />
      </g>
      <text x="416" y="43" fill="white">
        Coding agent
      </text>
      <text x="71" y="443" fill="#ff853d">
        KTPilot MCP
      </text>
    </svg>
  );
}
