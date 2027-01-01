export function Vault() {
  return (
    <svg
      className="vaultArt"
      viewBox="0 0 620 566"
      role="img"
      aria-label="Project access illustrated by a combination dial on a KTPilot vault"
      strokeLinejoin="round"
      fill="none"
    >
      <defs>
        <pattern
          id="secGrid"
          width="62"
          height="23"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 11.5L31 0 62 11.5 31 23Z"
            stroke="#383838"
            strokeWidth=".8"
          />
        </pattern>
        <linearGradient id="vaultFace" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#424242" />
          <stop offset=".56" stopColor="#252525" />
          <stop offset="1" stopColor="#161616" />
        </linearGradient>
        <linearGradient id="vaultOrange" x2="0" y2="1">
          <stop stopColor="#ff984e" />
          <stop offset=".65" stopColor="#ff610a" />
          <stop offset="1" stopColor="#e54b00" />
        </linearGradient>
        <pattern
          id="vaultHatch"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 7 7 0" stroke="#999" strokeOpacity=".22" />
        </pattern>
      </defs>
      <path d="M5 416 236 296 615 424 379 560Z" fill="url(#secGrid)" />
      <path d="M84 421L212 357L543 444L405 535Z" fill="#080808" />
      <path
        d="M86 96L222 24L554 117L418 189Z"
        fill="url(#vaultFace)"
        stroke="#929292"
      />
      <path d="M86 96L222 24L554 117L418 189Z" fill="url(#vaultHatch)" />
      <path d="M418 189L554 117V448L418 520Z" fill="#151515" stroke="#777" />
      <g transform="matrix(1 -.529 0 1 418 189)">
        <path d="M18 0V331M116 0V331" stroke="#4a4a4a" />
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            d={`M40 ${222 + i * 11}h56`}
            stroke="#555"
            strokeWidth="4"
            strokeLinecap="round"
          />
        ))}
        <rect
          x="44"
          y="45"
          width="48"
          height="6"
          fill="#ff6b14"
          rx="3"
          className="vaultLight"
        />
      </g>
      <g transform="matrix(1 .28 0 1 86 96)">
        <rect width="332" height="331" fill="url(#vaultFace)" stroke="#999" />
        <rect
          x="16"
          y="16"
          width="300"
          height="299"
          rx="13"
          fill="#090909"
          stroke="#555"
        />
        <rect
          x="23"
          y="23"
          width="284"
          height="284"
          rx="10"
          fill="url(#vaultFace)"
          stroke="#686868"
        />
        {[68, 226].map((y) => (
          <g key={y}>
            <rect
              x="-5"
              y={y}
              width="49"
              height="39"
              rx="5"
              fill="#161616"
              stroke="#777"
            />
            <rect
              x="10"
              y={y - 9}
              width="18"
              height="56"
              rx="5"
              fill="url(#vaultFace)"
              stroke="#888"
            />
            <path d={`M10 ${y + 18}h18`} stroke="#111" strokeWidth="3" />
          </g>
        ))}
        {[40, 290].map((x) =>
          [41, 289].map((y) => (
            <g key={x + y * 1000}>
              <circle cx={x} cy={y} r="5" fill="#111" stroke="#777" />
              <path d={`M${x - 2} ${y + 2}l4-4`} stroke="#999" />
            </g>
          )),
        )}
        <g transform="translate(167 165)">
          <circle r="111" fill="#111" stroke="#666" strokeWidth="2" />
          <circle r="102" fill="#1d1d1d" stroke="#050505" strokeWidth="6" />
          <circle r="89" fill="#a33300" stroke="#ff7833" strokeWidth="2" />
          <g transform="translate(-9 5)">
            <circle
              r="89"
              fill="url(#vaultOrange)"
              stroke="#ffab74"
              strokeWidth="2"
            />
            <g className="vaultDial">
              {Array.from({ length: 48 }, (_, i) => (
                <path
                  key={i}
                  transform={`rotate(${i * 7.5})`}
                  d={i % 4 ? "M0-82v6" : "M0-82v13"}
                  stroke="#2b1307"
                  strokeWidth={i % 4 ? 1.6 : 3}
                />
              ))}
              <circle cy="-62" r="4" fill="#fff" />
            </g>
            <circle r="52" fill="#ac3900" stroke="#ffb580" />
            <circle cx="-6" cy="3" r="51" fill="#151515" stroke="#ffab6b" />
            <path d="M-37-5 23-29 0 33-12 8Z" fill="#ff6518" />
            <path d="M-37-5 23-29-16 2Z" fill="#ffb17e" />
            <path d="M-16 2 23-29-12 8-17 17Z" fill="#c13b00" />
          </g>
          <path d="M-15-104H-3L-9-93Z" fill="#fff" />
        </g>
      </g>
    </svg>
  );
}
