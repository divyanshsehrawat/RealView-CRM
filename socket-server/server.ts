import { createServer } from "http";
import { Server } from "socket.io";

const PORT = process.env.SOCKET_PORT ? parseInt(process.env.SOCKET_PORT) : 3001;
const NEXT_APP_URL = process.env.NEXT_APP_URL ?? "http://localhost:3000";

const httpServer = createServer();

const io = new Server(httpServer, {
  cors: {
    origin: NEXT_APP_URL,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

io.on("connection", (socket) => {
  const orgId = socket.handshake.auth.orgId as string | undefined;

  if (!orgId) {
    console.log(`[socket] Connection rejected - no orgId provided`);
    socket.disconnect();
    return;
  }

  const room = `org:${orgId}`;
  socket.join(room);
  console.log(`[socket] ${socket.id} joined room ${room}`);

  socket.on("deal:moved", (data: { id: string; stage: string; title: string; actorName?: string }) => {
    socket.to(room).emit("deal:moved", data);
  });

  socket.on("deal:created", (data: { id: string; title: string; value: string; stage: string; contactName: string | null; contactId: string | null; actorName?: string }) => {
    socket.to(room).emit("deal:created", data);
  });

  socket.on("deal:updated", (data: { id: string; title: string; value: string; contactName: string | null; contactId: string | null; actorName?: string }) => {
    socket.to(room).emit("deal:updated", data);
  });

  socket.on("deal:deleted", (data: { id: string; actorName?: string }) => {
    socket.to(room).emit("deal:deleted", data);
  });

  socket.on("contact:created", (data: { id: string; name: string; actorName?: string }) => {
    socket.to(room).emit("contact:created", data);
  });

  socket.on("contact:deleted", (data: { id: string; actorName?: string }) => {
    socket.to(room).emit("contact:deleted", data);
  });

  socket.on(
    "message:new",
    (data: {
      id: string;
      content: string;
      createdAt: string;
      senderId: string;
      senderName: string;
    }) => {
      socket.to(room).emit("message:new", data);
    }
  );

  socket.on("disconnect", () => {
    console.log(`[socket] ${socket.id} left room ${room}`);
  });
});

httpServer.listen(PORT, () => {
  console.log(`[socket] RealView CRM Socket.io server running on port ${PORT}`);
  console.log(`[socket] Accepting connections from ${NEXT_APP_URL}`);
});
