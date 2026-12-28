import http from "node:http";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import { registerRoomHandlers } from "./socket/roomHandlers.js";
import { registerGameHandlers } from "./socket/gameHandlers.js";

// Last line of defence: one bad event should never take every room down.
process.on("uncaughtException", (err) => {
  console.error("Unhandled error (server kept running):", err);
});

const PORT = process.env.PORT ?? 3001;
// In production set CLIENT_ORIGIN to your deployed frontend URL(s), comma separated.
// When unset (local dev) any origin is allowed.
const origins = process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(",") : true;

const app = express();
app.use(cors({ origin: origins }));
app.get("/health", (_req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: origins } });

io.on("connection", (socket) => {
  registerRoomHandlers(io, socket);
  registerGameHandlers(io, socket);
});

server.listen(PORT, () => console.log(`Office Royale server listening on :${PORT}`));