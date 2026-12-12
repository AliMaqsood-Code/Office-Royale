import { useState } from "react";
import { THEMES, loadTheme, applyTheme } from "../../lib/theme.js";

export default function ThemeToggle() {
  const [theme, setTheme] = useState(loadTheme);

  function next() {
    const i = THEMES.findIndex((t) => t.id === theme);
    const id = THEMES[(i + 1) % THEMES.length].id;
    applyTheme(id);
    setTheme(id);
  }

  return (
    <button
      type="button"
      onClick={next}
      title="Switch theme"
      className="hud px-2 py-1 font-display text-[10px] hover:brightness-125"
    >
      {THEMES.find((t) => t.id === theme)?.label}
    </button>
  );
}