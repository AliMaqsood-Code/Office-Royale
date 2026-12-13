const KEY = "office-royale:cards";

export const THEMES = [
  { id: "breakroom", label: "Breakroom" },
  { id: "warroom", label: "War Room" },
  { id: "guild", label: "Guild" },
];

export function loadTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    return THEMES.some((t) => t.id === saved) ? saved : "breakroom";
  } catch {
    return "breakroom";
  }
}

export function applyTheme(id) {
  document.documentElement.dataset.cards = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // storage blocked: the choice just won't be remembered
  }
}