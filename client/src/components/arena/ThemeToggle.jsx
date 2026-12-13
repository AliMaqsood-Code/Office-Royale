import { useState } from "react";
import { THEMES, loadTheme, applyTheme } from "../../lib/theme.js";

// Cycles through the card skins.
export default function ThemeToggle() {
  const [skin, setSkin] = useState(loadTheme);

  function next() {
    const i = THEMES.findIndex((t) => t.id === skin);
    const id = THEMES[(i + 1) % THEMES.length].id;
    applyTheme(id);
    setSkin(id);
  }

  return (
    <button
      type="button"
      onClick={next}
      title="Switch card style"
      className="hud px-2 py-1 font-display text-[10px] hover:brightness-125"
    >
      CARDS: {THEMES.find((t) => t.id === skin)?.label.toUpperCase()}
    </button>
  );
}