import { useState } from "react";
import { hueOf, initials } from "../../lib/cardStyle.js";

// Image paths that failed to load, so we don't retry them on every render.
const failed = new Set();

function Emblem({ className = "" }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="36" />
      <path d="M33 67L67 33M33 33L67 67" />
      <circle cx="50" cy="50" r="6" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Fills whatever box it is put in. Shows the card's image if there is one, otherwise a
// colored placeholder with initials. No template at all means "face-down" (the emblem).
export default function Portrait({ template, className = "" }) {
  const [, setTick] = useState(0);
  const src = template?.image;
  const showImage = Boolean(src) && !failed.has(src);

  let background = "linear-gradient(#3b4768, #1e2742)";
  if (template) {
    const hue = hueOf(template.characterGroupId ?? template.name);
    const l = template.form === "Normal" ? 46 : 36; // other forms are a bit darker
    background = `linear-gradient(hsl(${hue} 60% ${l + 12}%), hsl(${hue} 60% ${l}%))`;
  }

  return (
    <div className={`@container absolute inset-0 overflow-hidden ${className}`} style={{ background }}>
      <div className="sunburst absolute inset-0" />
      {showImage ? (
        <img
          src={src}
          alt={template.name}
          draggable={false}
          onError={() => {
            failed.add(src);
            setTick((n) => n + 1);
          }}
          className={`absolute inset-0 h-full w-full object-cover object-[50%_20%] ${template.pixelArt ? "pixelated" : ""}`}
        />
      ) : template ? (
        <div className="absolute inset-0 flex items-center justify-center text-[42cqw] font-extrabold leading-none text-white/90 [text-shadow:0_4px_0_rgb(0_0_0/0.25)]">
          {initials(template.name)}
        </div>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-white/30">
          <Emblem className="w-1/2" />
        </div>
      )}
    </div>
  );
}