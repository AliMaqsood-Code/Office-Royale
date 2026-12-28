import { useGame } from "../store/gameStore.js";
import Selection from "./game/Selection.jsx";
import Battle from "./game/Battle.jsx";

export default function Game() {
  const match = useGame((s) => s.match);
  const catalog = useGame((s) => s.catalog);

  if (!match || !catalog) {
    return <p className="p-6 text-center text-dim">Loading match...</p>;
  }
  return match.phase === "selecting" ? <Selection /> : <Battle />;
}