"use client";

import { useState, useEffect, useRef } from "react";
import { sendMessage } from "./actions";
import { useRealtime } from "@/components/RealtimeProvider";

type Message = {
  id: string;
  content: string;
  createdAt: string;
  senderId: string;
  senderName: string;
};

export default function ChatClient({
  initialMessages,
  currentUserId,
}: {
  initialMessages: Message[];
  currentUserId: string;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const { socket, onMessageNew } = useRealtime();
  const bottomRef = useRef<HTMLDivElement>(null);

  // Listen for messages sent by other connected users.
  useEffect(() => {
    if (!socket) return;

    const off = onMessageNew((e) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === e.id)) return prev;
        return [...prev, e];
      });
    });

    return () => off();
  }, [socket, onMessageNew]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() || sending) return;

    setSending(true);
    const formData = new FormData();
    formData.set("content", content.trim());
    const result = await sendMessage(formData);
    setSending(false);

    if (result?.success && result.message) {
      setMessages((prev) => [...prev, result.message]);
      socket?.emit("message:new", result.message);
      setContent("");
    }
  }

  return (
    <div className="flex flex-1 flex-col rounded-xl border border-[#262626] bg-[#161616]">
      <div className="flex-1 space-y-3 overflow-y-auto p-5" style={{ maxHeight: "60vh" }}>
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-[#8b8b8b]">
            No messages yet. Say hello to your team.
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.senderId === currentUserId;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                    isMine
                      ? "bg-[#6366f1] text-white"
                      : "bg-[#0a0a0a] text-[#ededed]"
                  }`}
                >
                  {m.content}
                </div>
                <p className="mt-1 px-1 text-xs text-[#8b8b8b]">
                  {isMine ? "You" : m.senderName} ·{" "}
                  {new Date(m.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex gap-2 border-t border-[#262626] p-4"
      >
        <input
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Message your team..."
          className="flex-1 rounded-md border px-3 py-2 text-sm transition-colors"
        />
        <button
          type="submit"
          disabled={sending || !content.trim()}
          className="rounded-md bg-[#6366f1] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#818cf8] disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}