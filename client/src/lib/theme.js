// Card skins. The host picks one in the lobby and everyone in the room sees it.
export const CARD_SKINS = [
  { id: "breakroom", label: "Breakroom", swatch: "#f0e0b8" },
  { id: "warroom", label: "War Room", swatch: "#17284a" },
  { id: "guild", label: "Guild", swatch: "#d8b878" },
];

export function setCardSkin(id) {
  document.documentElement.dataset.cards = id;
}