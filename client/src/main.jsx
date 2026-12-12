import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import App from "./App.jsx";
import { initSocket } from "./socket/socket.js";
import { applyTheme, loadTheme } from "./lib/theme.js";

initSocket(); // once, outside React, so re-renders never create duplicate listeners

applyTheme(loadTheme());
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);