import { useEffect, useRef } from "react";
import { useFx } from "./fxStore.js";
import Icon from "../components/cards/Icon.jsx";
import { STAT_META } from "../lib/cardStyle.js";

const LAYER = "pointer-events-none absolute inset-0 z-20";

// Each particle is [dx, dy, rotation, delay]: where it flies to and when it starts.
const SPECS = {
  paper: [
    ["-70px", "-40px", "-200deg", "0ms"],
    ["60px", "-55px", "160deg", "60ms"],
    ["-45px", "35px", "240deg", "120ms"],
    ["75px", "25px", "-180deg", "40ms"],
    ["0px", "-70px", "90deg", "90ms"],
    ["-20px", "55px", "-120deg", "150ms"],
  ],
  splash: [
    ["55px", "0px", "0deg", "0ms"],
    ["39px", "39px", "0deg", "20ms"],
    ["0px", "55px", "0deg", "0ms"],
    ["-39px", "39px", "0deg", "30ms"],
    ["-55px", "0px", "0deg", "10ms"],
    ["-39px", "-39px", "0deg", "0ms"],
    ["0px", "-55px", "0deg", "25ms"],
    ["39px", "-39px", "0deg", "15ms"],
  ],
  fire: [
    ["-22px", "-70px", "0deg", "0ms"],
    ["0px", "-85px", "0deg", "80ms"],
    ["22px", "-65px", "0deg", "40ms"],
    ["-10px", "-95px", "0deg", "140ms"],
    ["14px", "-80px", "0deg", "110ms"],
  ],
  sparkle: [
    ["-30px", "-60px", "0deg", "0ms"],
    ["26px", "-72px", "0deg", "90ms"],
    ["-6px", "-88px", "0deg", "180ms"],
    ["38px", "-45px", "0deg", "50ms"],
  ],
  steam: [
    ["-16px", "-70px", "0deg", "0ms"],
    ["6px", "-86px", "0deg", "150ms"],
    ["20px", "-66px", "0deg", "300ms"],
  ],
};

function Particles({ kind }) {
  return SPECS[kind].map(([dx, dy, rot, delay], i) => (
    <span
      key={i}
      className={`fx-p fx-p-${kind}`}
      style={{ "--dx": dx, "--dy": dy, "--rot": rot, animationDelay: delay }}
    />
  ));
}

function Flash({ color }) {
  return <div className="fx-flash" style={{ "--c": color }} />;
}

// The look of each named effect. Ability data picks one with "fx": "zap" and so on.
function Effect({ name }) {
  switch (name) {
    case "slash":
      return (
        <>
          <Flash color="rgb(255 80 80 / 0.35)" />
          <div className="fx-slash" />
        </>
      );
    case "zap":
      return (
        <>
          <Flash color="rgb(255 255 255 / 0.6)" />
          <svg className="fx-zap" viewBox="0 0 60 80" aria-hidden="true">
            <polygon
              points="36,0 8,46 28,46 20,80 52,30 32,30"
              fill="#ffe14d"
              stroke="#fff"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </svg>
        </>
      );
    case "fire":
      return (
        <>
          <Flash color="rgb(255 120 30 / 0.35)" />
          <Particles kind="fire" />
        </>
      );
    case "paper":
      return <Particles kind="paper" />;
    case "splash":
      return <Particles kind="splash" />;
    case "reflect":
      return (
        <>
          <Flash color="rgb(80 220 255 / 0.35)" />
          <div className="fx-ring" />
        </>
      );
    case "sparkle":
      return (
        <>
          <Flash color="rgb(74 222 128 / 0.25)" />
          <Particles kind="sparkle" />
        </>
      );
    case "steam":
      return <Particles kind="steam" />;
    default:
      return <div className="fx-impact" />; // "impact"
  }
}

function Call({ text, warn = false }) {
  return (
    <div className={LAYER}>
      <div className={`fx-call ${warn ? "fx-call-warn" : ""}`}>{text}</div>
    </div>
  );
}

function Overlay({ fx, playerId }) {
  if (!fx) return null;
  const key = fx.id; // a new key replays the animation, even for two identical events in a row

  switch (fx.type) {
    case "action":
      return fx.actor === playerId ? <Call key={key} text={`${fx.name.toUpperCase()}!`} /> : null;
    case "timeout":
      return fx.actor === playerId ? <Call key={key} text="TIME'S UP!" warn /> : null;
    case "damage":
      return fx.target === playerId ? (
        <div key={key} className={LAYER}>
          <Effect name={fx.fx} />
          <div className="fx-num fx-num-dmg">-{fx.amount}</div>
        </div>
      ) : null;
    case "heal":
      return fx.target === playerId ? (
        <div key={key} className={LAYER}>
          <Effect name={fx.fx} />
          <div className="fx-num fx-num-heal">+{fx.amount}</div>
        </div>
      ) : null;
    case "buff": {
      if (fx.target !== playerId) return null;
      const up = fx.amount > 0;
      return (
        <div key={key} className={LAYER}>
          <div className={`fx-buff ${up ? "fx-buff-up" : "fx-buff-down"}`}>
            <Icon name={up ? "arrowUp" : "arrowDown"} className="h-8 w-8" />
            <span>
              {STAT_META[fx.stat]?.label} {up ? "+" : ""}
              {fx.amount}
            </span>
          </div>
        </div>
      );
    }
    case "defend":
      return fx.actor === playerId ? (
        <div key={key} className={LAYER}>
          <div className="fx-guard">
            <Icon name="shield" className="h-10 w-10" />
          </div>
        </div>
      ) : null;
    case "switch":
      return fx.actor === playerId ? (
        <div key={key}>
          <div className={LAYER}>
            <Flash color="rgb(255 255 255 / 0.5)" />
          </div>
          <Call text={`${fx.card} IN!`} />
        </div>
      ) : null;
    default:
      return null;
  }
}

// Wraps a player's card. The card shakes when it is hit, and the effect plays on top of it.
export default function FxTarget({ playerId, className = "", children }) {
  const fx = useFx((s) => s.current);
  const ref = useRef(null);
  const hit = fx?.type === "damage" && fx.target === playerId;

  useEffect(() => {
    if (!hit || !ref.current?.animate) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    ref.current.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-7px) rotate(-1.5deg)" },
        { transform: "translateX(6px) rotate(1deg)" },
        { transform: "translateX(-4px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 360, easing: "ease-out" }
    );
  }, [hit, fx?.id]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      {children}
      <Overlay fx={fx} playerId={playerId} />
    </div>
  );
}