// Small inline icons. `currentColor` means the text color decides the icon color.
const FILLED = new Set(["heart", "star", "burst", "bolt", "shield", "moon"]);

const PATHS = {
  heart:
    "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z",
  star: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  burst:
    "M22 12 16.16 10.28 19.07 4.93 13.72 7.84 12 2 10.28 7.84 4.93 4.93 7.84 10.28 2 12 7.84 13.72 4.93 19.07 10.28 16.16 12 22 13.72 16.16 19.07 19.07 16.16 13.72Z",
  bolt: "M13 2L4.5 13.5H11L10 22l9-12h-6.5z",
  shield: "M12 2.5l8 3v6c0 5.2-3.4 8.6-8 10-4.6-1.4-8-4.8-8-10v-6z",
  moon: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  sword: "M20 4L8 16M5 13l6 6M8 16l-3.5 3.5",
  plus: "M12 5v14M5 12h14",
  arrowUp: "M12 19V5M6 11l6-6 6 6",
  arrowDown: "M12 5v14M6 13l6 6 6-6",
  reflect: "M4 9h13l-3-3M20 15H7l3 3",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
};

export default function Icon({ name, className = "h-4 w-4" }) {
  const filled = FILLED.has(name);
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name] ?? PATHS.star} />
    </svg>
  );
}