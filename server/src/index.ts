import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";

import { RoomManager } from "./domain/RoomManager";
import { roomsRouter } from "./routes/rooms";
import { registerRoomHandlers } from "./sockets/roomHandlers";
import { registerPlaybackHandlers } from "./sockets/playbackHandlers";
import { registerRoleHandlers } from "./sockets/roleHandlers";
import { registerChatHandlers } from "./sockets/chatHandlers";
import { pool, initializeDb } from './db/pool';

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "https://ai-resume-builder-silk-pi.vercel.app" // Add your Vercel URL for production
];

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
  },
});

const roomManager = new RoomManager(io);

// REST API
app.use("/api/rooms", roomsRouter(roomManager));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Socket Connection
io.on("connection", (socket) => {
  console.log("User Connected:", socket.id);
  console.log("Socket Data:", socket.data);

  registerRoomHandlers(socket, roomManager);
  registerPlaybackHandlers(socket, roomManager);
  registerRoleHandlers(socket, roomManager);
  registerChatHandlers(socket, roomManager);

  socket.on("disconnect", () => {
    console.log("User Disconnected:", socket.id);
  });
});

// Bootstrap Server & DB
async function startServer() {
  try {
    // 1. Ensure tables exist in PostgreSQL first
    await initializeDb();

    // 2. Rehydrate state from DB into memory
    await roomManager.rehydrate();

    // 3. Start listening for requests
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

startServer();