"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { getSocket, disconnectSocket } from "@/lib/socket";
import type { Socket } from "socket.io-client";

type DealMovedEvent = { id: string; stage: string; title: string; actorName?: string };
type DealCreatedEvent = {
  id: string;
  title: string;
  value: string;
  stage: string;
  contactName: string | null;
  contactId: string | null;
  actorName?: string;
};
type DealUpdatedEvent = {
  id: string;
  title: string;
  value: string;
  contactName: string | null;
  contactId: string | null;
  actorName?: string;
};
type DealDeletedEvent = { id: string; actorName?: string };
type ContactCreatedEvent = { id: string; name: string; actorName?: string };
type ContactDeletedEvent = { id: string; actorName?: string };
type MessageNewEvent = {
  id: string;
  content: string;
  createdAt: string;
  senderId: string;
  senderName: string;
};

type Notification = {
  id: string;
  message: string;
  timestamp: number;
};

type RealtimeContextValue = {
  socket: Socket | null;
  notifications: Notification[];
  unreadCount: number;
  clearNotifications: () => void;
  onDealMoved: (cb: (e: DealMovedEvent) => void) => () => void;
  onDealCreated: (cb: (e: DealCreatedEvent) => void) => () => void;
  onDealUpdated: (cb: (e: DealUpdatedEvent) => void) => () => void;
  onDealDeleted: (cb: (e: DealDeletedEvent) => void) => () => void;
  onContactCreated: (cb: (e: ContactCreatedEvent) => void) => () => void;
  onContactDeleted: (cb: (e: ContactDeletedEvent) => void) => () => void;
  onMessageNew: (cb: (e: MessageNewEvent) => void) => () => void;
};

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) throw new Error("useRealtime must be used within RealtimeProvider");
  return ctx;
}

export default function RealtimeProvider({
  orgId,
  children,
}: {
  orgId: string;
  children: React.ReactNode;
}) {
  const socketRef = useRef<Socket | null>(null);
  const [socketInstance, setSocketInstance] = useState<Socket | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const addNotification = useCallback((message: string) => {
    const notification: Notification = {
      id: `${Date.now()}-${Math.random()}`,
      message,
      timestamp: Date.now(),
    };
    setNotifications((prev) => [notification, ...prev].slice(0, 20));
    setUnreadCount((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const s = getSocket(orgId);
    socketRef.current = s;
    setSocketInstance(s);

    s.on("deal:moved", (e: DealMovedEvent) => {
      const who = e.actorName ?? "Someone";
      addNotification(`${who} moved "${e.title}" to ${e.stage.toLowerCase()}`);
    });

    s.on("deal:created", (e: DealCreatedEvent) => {
      const who = e.actorName ?? "Someone";
      addNotification(`${who} created deal "${e.title}"`);
    });

    s.on("deal:deleted", (e: DealDeletedEvent) => {
      const who = e.actorName ?? "Someone";
      addNotification(`${who} deleted a deal`);
    });

    s.on("contact:created", (e: ContactCreatedEvent) => {
      const who = e.actorName ?? "Someone";
      addNotification(`${who} added contact "${e.name}"`);
    });

    s.on("contact:deleted", (e: ContactDeletedEvent) => {
      const who = e.actorName ?? "Someone";
      addNotification(`${who} deleted a contact`);
    });

    return () => {
      s.off("deal:moved");
      s.off("deal:created");
      s.off("deal:deleted");
      s.off("contact:created");
      s.off("contact:deleted");
      disconnectSocket();
      socketRef.current = null;
      setSocketInstance(null);
    };
  }, [orgId, addNotification]);

  const clearNotifications = useCallback(() => {
    setUnreadCount(0);
  }, []);

  const onDealMoved = useCallback(
    (cb: (e: DealMovedEvent) => void) => {
      const s = socketRef.current;
      if (!s) return () => {};
      s.on("deal:moved", cb);
      return () => s.off("deal:moved", cb);
    },
    []
  );

  const onDealCreated = useCallback(
    (cb: (e: DealCreatedEvent) => void) => {
      const s = socketRef.current;
      if (!s) return () => {};
      s.on("deal:created", cb);
      return () => s.off("deal:created", cb);
    },
    []
  );

  const onDealUpdated = useCallback(
    (cb: (e: DealUpdatedEvent) => void) => {
      const s = socketRef.current;
      if (!s) return () => {};
      s.on("deal:updated", cb);
      return () => s.off("deal:updated", cb);
    },
    []
  );

  const onDealDeleted = useCallback(
    (cb: (e: DealDeletedEvent) => void) => {
      const s = socketRef.current;
      if (!s) return () => {};
      s.on("deal:deleted", cb);
      return () => s.off("deal:deleted", cb);
    },
    []
  );

  const onContactCreated = useCallback(
    (cb: (e: ContactCreatedEvent) => void) => {
      const s = socketRef.current;
      if (!s) return () => {};
      s.on("contact:created", cb);
      return () => s.off("contact:created", cb);
    },
    []
  );

  const onContactDeleted = useCallback(
    (cb: (e: ContactDeletedEvent) => void) => {
      const s = socketRef.current;
      if (!s) return () => {};
      s.on("contact:deleted", cb);
      return () => s.off("contact:deleted", cb);
    },
    []
  );

  const onMessageNew = useCallback((cb: (e: MessageNewEvent) => void) => {
    const s = socketRef.current;
    if (!s) return () => {};
    s.on("message:new", cb);
    return () => s.off("message:new", cb);
  }, []);

  return (
    <RealtimeContext.Provider
      value={{
        socket: socketInstance,
        notifications,
        unreadCount,
        clearNotifications,
        onDealMoved,
        onDealCreated,
        onDealUpdated,
        onDealDeleted,
        onContactCreated,
        onContactDeleted,
        onMessageNew,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}
