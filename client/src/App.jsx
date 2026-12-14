import { useEffect } from "react";
import { useGame } from "./store/gameStore.js";
import Home from "./pages/Home.jsx";
import Lobby from "./pages/Lobby.jsx";
import Game from "./pages/Game.jsx";
import Gallery from "./pages/Gallery.jsx";
import { setCardSkin } from "./lib/theme.js";

function ErrorToast() {
  const error = useGame((s) => s.error);
  const clearError = useGame((s) => s.clearError);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(clearError, 5000);
    return () => clearTimeout(timer);
  }, [error, clearError]);

  if (!error) return null;
  return (
    <div
      role="alert"
      onClick={clearError}
      className="fixed inset-x-0 top-4 z-50 mx-auto w-fit max-w-[90vw] cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm shadow-lg"
    >
      {error}
    </div>
  );
}

function ConnectionBanner() {
  const connected = useGame((s) => s.connected);
  if (connected) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 bg-amber-600 px-4 py-2 text-center text-sm font-medium text-slate-900">
      Connecting to the server...
    </div>
  );
}

// Dev-only design playground at /?gallery
const isGallery = import.meta.env.DEV && new URLSearchParams(window.location.search).has("gallery");

export default function App() {
  const room = useGame((s) => s.room);
  const cardSkin = room?.settings.cardTheme ?? "breakroom";
  useEffect(() => {
    setCardSkin(cardSkin);
  }, [cardSkin]);
  if (isGallery) return <Gallery />;

  let screen;
  let shell = "scene"; // home and lobby sit on the breakroom table
  if (!room) screen = <Home />;
  else if (room.phase === "lobby") screen = <Lobby />;
  else {
    screen = <Game />;
    shell = "arena"; // the match screens keep their current look for now
  }

  return (
    <>
      <div className={shell}>{screen}</div>
      <ErrorToast />
      <ConnectionBanner />
    </>
  );
}