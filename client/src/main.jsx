import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import App from "./App.jsx";
import { initSocket } from "./socket/socket.js";

initSocket(); // once, outside React, so re-renders never create duplicate listeners

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);