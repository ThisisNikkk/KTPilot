"use client";

import { useEffect, useRef } from "react";
import { orders } from "../sample.json";

const stages = ["known", "lost", "captured", "published"] as const;

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

export function ScrollScene() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scene = ref.current!;
    const steps = Array.from(
      scene
        .closest("main")!
        .querySelectorAll<HTMLElement>("[data-handover-step]"),
    );
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const compact = matchMedia("(max-width: 760px)");
    let frame = 0;
    function draw() {
      frame = 0;
      if (reduced.matches) return;
      const centers = steps.map((el) => {
        const box = el.getBoundingClientRect();
        return box.top + box.height / 2;
      });
      const focus = innerHeight * (compact.matches ? 0.69 : 0.5);
      if (centers[0] > innerHeight * 1.6 || centers[3] < -innerHeight * 0.6)
        return;
      let position = 0;
      for (let i = 0; i < 3; i++)
        position += Math.min(
          1,
          Math.max(0, (focus - centers[i]) / (centers[i + 1] - centers[i])),
        );
      const loss = ease((position - 0.08) / 0.65);
      // Scroll distances are measured between successive caption centers.
      const change = ease((position - 1.13) / 0.14);
      const clearGraph = ease((position - 2.21) / 0.12);
      const capture = ease((position - 2.33) / 0.18);
      const publish = ease((position - 2.53) / 0.28);
      const stage = stages[Math.round(position)];
      if (scene.dataset.stage !== stage) scene.dataset.stage = stage;
      const values = {
        arrival: ease((position - 0.49) / 0.42) - change,
        change,
        repo: ease((position - 1.27) / 0.16) - clearGraph,
        cable: ease((position - 1.37) / 0.15),
        graph: ease((position - 1.48) / 0.1) - clearGraph,
        branches: ease((position - 1.55) / 0.18),
        leaves: ease((position - 1.64) / 0.13),
        question: ease((position - 1.8) / 0.18) - clearGraph,
        disconnected: loss - publish,
        capture,
        publish,
        drift: loss - capture,
        known: 1 - loss,
        draft: capture - ease((position - 2.51) / 0.12),
        approved: ease((position - 2.63) / 0.14),
      };
      for (const [key, value] of Object.entries(values))
        scene.style.setProperty("--" + key, String(value));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(scene.closest("main")!);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    draw();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
    };
  }, []);
  return (
    <div className="sceneTrack">
      <div
        ref={ref}
        className="knowledgeScene"
        role="img"
        aria-label="How knowledge leaves and returns to the code"
      >
        <Drawing />
      </div>
    </div>
  );
}

export function Still({ published = false }: { published?: boolean }) {
  return (
    <div
      className="knowledgeStill"
      data-end={published}
      role="img"
      aria-label={
        published
          ? "Published answer linked to pricing.py"
          : "The code has lost its explanation"
      }
    >
      <Drawing still={published ? "published" : "lost"} />
    </div>
  );
}

function NewDeveloper() {
  return (
    <g className="newDeveloper">
      <circle cx="94" cy="74" r="50" fill="#252525" stroke="#777" />
      <path d="M65 92V61C65 19 119 22 116 63L124 96Z" fill="#0b0b0b" />
      <path
        d="M54 104Q58 83 88 82Q108 80 124 111Q90 141 54 104"
        fill="#ffe2c4"
      />
      <path d="M83 76V88Q93 100 99 87V74" fill="#bf724c" />
      <path
        d="M75 64Q75 39 97 42Q118 43 111 76Q103 92 87 81L80 69Q71 70 75 64"
        fill="#e79868"
      />
      <path
        d="M70 65Q65 39 90 36Q111 34 114 53L99 47Q97 57 70 65"
        fill="#101010"
      />
      <path
        d="M93 62v2M106 62v2M97 74q4 2 7-1"
        stroke="#201412"
        strokeWidth="2.6"
      />
      <path
        d="M69 118H135L145 86H91L82 115H69Z"
        fill="#303030"
        stroke="#aaa"
        strokeWidth="2"
      />
      <path d="M106 102l15-6-6 14-2-6Z" fill="#ff7125" />
      <text x="94" y="149">
        New developer
      </text>
    </g>
  );
}

function HandoverGraph() {
  return (
    <>
      <g className="githubConnection">
        <circle cx="85" cy="82" r="48" fill="#232323" stroke="#777" />
        <g stroke="#fff" strokeWidth="4">
          <path d="M72 58V105M72 94Q100 94 100 70" />
          {[
            [72, 58],
            [72, 105],
            [100, 64],
          ].map(([x, y]) => (
            <circle key={y} cx={x} cy={y} r="7" fill="#232323" />
          ))}
        </g>
        <g className="connectionTick">
          <circle
            cx="119"
            cy="115"
            r="16"
            fill="#ff762b"
            stroke="#101010"
            strokeWidth="3"
          />
          <path d="M112 115l5 5 9-10" stroke="#111" strokeWidth="3" />
        </g>
        <text x="85" y="160">
          GitHub
        </text>
        <path
          className="repoCable"
          pathLength="1"
          strokeDasharray="1"
          d="M133 82H168Q184 82 184 66V61Q184 46 200 46H270"
          stroke="#ff762b"
          strokeWidth="3"
        />
      </g>
      <g className="checkoutGraph">
        <g className="graphBranches" strokeWidth="3">
          <path
            pathLength="1"
            strokeDasharray="1"
            d="M349 69V82Q349 94 337 94H264Q252 94 252 106V119"
            stroke="#ff762b"
          />
          <path
            pathLength="1"
            strokeDasharray="1"
            d="M349 69V82Q349 94 361 94H434Q446 94 446 106V119"
            stroke="#888"
          />
        </g>
        <rect
          x="270"
          y="22"
          width="158"
          height="48"
          rx="9"
          fill="#252525"
          stroke="#777"
        />
        <text x="349" y="53">
          service.py
        </text>
        <g className="graphLeaves">
          <rect
            x="173"
            y="119"
            width="158"
            height="48"
            rx="9"
            fill="#351e12"
            stroke="#ff762b"
            strokeWidth="2"
          />
          <text x="252" y="150">
            pricing.py
          </text>
          <rect
            x="367"
            y="119"
            width="158"
            height="48"
            rx="9"
            fill="#252525"
            stroke="#777"
          />
          <text x="446" y="150">
            store.py
          </text>
          <path
            d="M252 168V192Q252 202 265 202H268Q280 202 280 214V355"
            stroke="#ff762b"
            strokeDasharray="4 7"
            strokeWidth="2"
          />
        </g>
      </g>
      <g className="pilotQuestion">
        <rect
          x="43"
          y="219"
          width="474"
          height="104"
          rx="12"
          fill="#241b17"
          stroke="#ff762b"
          strokeWidth="2"
        />
        <path d="M66 246L98 234L86 265L80 252Z" fill="#ff762b" />
        <text x="111" y="257" style={{ textAnchor: "start", fill: "#ff995f" }}>
          KTPilot asks
        </text>
        <text x="280" y="298" style={{ fontSize: 22 }}>
          Do coupons need to stay disabled?
        </text>
      </g>
    </>
  );
}

function Drawing({ still }: { still?: "lost" | "published" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 560 486"
      className="evidenceDrawing"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g
        className="sourceGuide"
        stroke="#515151"
        strokeWidth="1.5"
        strokeDasharray="3 7"
      >
        <path d="M94 151V175Q94 203 122 203H438Q466 203 466 175V151M280 151V354" />
      </g>
      <g className="signalPaths" stroke="#ff762b" strokeWidth="3">
        {[
          "M94 151V175Q94 203 122 203H280V251",
          "M466 151V175Q466 203 438 203H280V251",
          "M280 151V251",
          "M280 267V352",
        ].map((d) => (
          <path key={d} pathLength="1" strokeDasharray="1" d={d} />
        ))}
      </g>
      {still !== "published" && (
        <g className="sourcePerson">
          <circle cx="94" cy="75" r="48" fill="#292929" stroke="#666" />
          <path
            d="M56 102Q57 87 80 85H108Q130 88 132 102Q95 143 56 102"
            fill="#ff6411"
          />
          <path
            d="M85 76V90Q95 101 103 90V75"
            fill="#e6a275"
            stroke="#111"
            strokeWidth="2"
          />
          <path
            d="M75 55Q75 37 96 40Q117 41 113 65L115 73L109 74Q107 90 96 88Q78 86 77 70"
            fill="#ffcfac"
            stroke="#111"
            strokeWidth="2"
          />
          <path
            d="M80 70Q59 43 81 38Q88 29 101 36Q118 30 120 48Q114 59 91 52L86 68Z"
            fill="#101010"
          />
          <path d="M77 63Q69 58 74 70L80 73" fill="#ffcfac" />
          <g stroke="#151515" strokeWidth="2">
            <circle cx="95" cy="63" r="6" />
            <circle cx="111" cy="63" r="6" />
            <path d="M101 63H105M89 63L79 60M99 78L104 79" />
          </g>
          <path
            d="M68 91L88 108L84 119M119 92L101 108L104 119"
            stroke="#803400"
            strokeWidth="2"
          />
          <text x="94" y="149">
            Developer
          </text>
        </g>
      )}
      {still !== "published" && <NewDeveloper />}
      {!still && <HandoverGraph />}
      {still !== "published" && (
        <g className="sourceCommit">
          <g stroke="#ff813d" strokeWidth="5">
            <path d="M224 76H258M302 76H336" />
            <circle cx="280" cy="76" r="22" fill="#242424" />
          </g>
          <text x="280" y="149">
            Git commit
          </text>
        </g>
      )}
      {still !== "published" && (
        <g className="sourceComment">
          <path
            d="M424 38H508Q520 38 520 50V94Q520 106 508 106H447L424 121V106Q412 106 412 94V50Q412 38 424 38Z"
            fill="#292929"
            stroke="#777"
          />
          <path
            d="M438 86L448 58M454 86L464 58"
            stroke="#ff813d"
            strokeWidth="4"
          />
          <path d="M476 66H501M476 80H493" stroke="#ddd" strokeWidth="4" />
          <text x="466" y="149">
            Comment
          </text>
        </g>
      )}
      {still !== "lost" && (
        <g className="mapSources">
          <g stroke="#ff813d" strokeWidth="4">
            <path d="M68 40V111M68 94Q119 94 119 52" />
            {[
              [68, 40],
              [68, 111],
              [119, 52],
            ].map(([x, y]) => (
              <circle key={y} cx={x} cy={y} r="11" fill="#292929" />
            ))}
            <path d="M280 59V76M240 94V76H320V94" />
            {[
              [260, 30],
              [220, 94],
              [300, 94],
            ].map(([x, y]) => (
              <rect
                key={x}
                x={x}
                y={y}
                width="40"
                height="28"
                rx="5"
                fill="#292929"
              />
            ))}
            <path d="M429 46H419V120H483V110" stroke="#999" />
            <path d="M436 28H484L506 50V105H436Z" fill="#232323" />
            <path d="M484 28V50H506M450 65H490M450 80H476" />
          </g>
          <text x="94" y="149">
            Git repo
          </text>
          <text x="280" y="149">
            Feature map
          </text>
          <text x="466" y="149">
            Documents
          </text>
        </g>
      )}
      {!still && (
        <g className="knownReason">
          <rect
            x="148"
            y="230"
            width="264"
            height="58"
            rx="29"
            fill="#241b17"
            stroke="#ff762b"
          />
          <text x="280" y="266">
            Coupons disabled
          </text>
        </g>
      )}
      {still !== "published" && (
        <g className="lostReason">
          <circle
            cx="280"
            cy="241"
            r="32"
            fill="#151515"
            stroke="#ff8340"
            strokeWidth="2"
            strokeDasharray="5 6"
          />
          <text x="280" y="252" style={{ fontSize: 34, fill: "#ff9855" }}>
            ?
          </text>
          <rect x="172" y="282" width="216" height="36" fill="#111" />
          <text x="280" y="307">
            No reason in Git
          </text>
        </g>
      )}
      {still !== "lost" && (
        <g className="savedReason">
          <rect
            x="81"
            y="218"
            width="398"
            height="102"
            rx="10"
            fill="#ff6614"
          />
          <path d="M105 245L144 230L129 270L122 253Z" fill="white" />
          <path d="M122 253L144 230L117 249Z" fill="#ffae84" />
          <text x="158" y="257" className="draftText">
            KTPilot · In review
          </text>
          <text x="158" y="257" className="publishedText">
            Approved · {orders.decision.id}
          </text>
          <text x="106" y="297">
            Client payment pending
          </text>
        </g>
      )}
      <g>
        <rect
          x="52"
          y="355"
          width="456"
          height="114"
          rx="10"
          fill="#1e1e1e"
          stroke="#555"
        />
        <path d="M53 405H507" stroke="#444" />
        <path
          d="M81 374L73 381L81 388M98 374L106 381L98 388M92 371L87 391"
          stroke="#ff7833"
          strokeWidth="2"
        />
        <text x="178" y="388">
          pricing.py
        </text>
        <text x="439" y="388" style={{ fill: "#aaa", fontSize: 17 }}>
          {orders.revision.slice(0, 7)}
        </text>
        <text x="280" y="445" className="flagLine">
          COUPONS_ENABLED = <tspan fill="#ff965e">False</tspan>
        </text>
        <circle
          cx="280"
          cy="355"
          r="6"
          stroke="#181818"
          strokeWidth="2"
          fill="#ff7128"
        />
      </g>
      <g className="approval">
        <rect
          x="52"
          y="355"
          width="456"
          height="114"
          rx="10"
          stroke="#ff762b"
          strokeWidth="2"
        />
        <circle cx="280" cy="355" r="16" fill="#ff762b" />
        <path d="M273 355l5 5 9-10" stroke="#111" strokeWidth="3" />
      </g>
    </svg>
  );
}
