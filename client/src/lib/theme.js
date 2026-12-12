const KEY = "office-royale:theme";

export const THEMES = [
  { id: "arcade", label: "Arcade" },
  { id: "egypt", label: "Pharaoh" },
];

export function loadTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    return THEMES.some((t) => t.id === saved) ? saved : "arcade";
  } catch {
    return "arcade";
  }
}

export function applyTheme(id) {
  document.documentElement.dataset.theme = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // storage blocked: the theme just won't be remembered
  }
}