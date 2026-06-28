"use client";

import { useState } from "react";
import { useRealtime } from "./RealtimeProvider";

export default function NotificationBell() {
  const { notifications, unreadCount, clearNotifications } = useRealtime();
  const [open, setOpen] = useState(false);

  function handleOpen() {
    setOpen((o) => !o);
    if (!open) clearNotifications();
  }

  return (
    <div className="relative">
      <button
        onClick={handleOpen}
        className="relative rounded-md border border-[#262626] bg-[#161616] px-3 py-1.5 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
        aria-label="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#6366f1] text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-72 rounded-lg border border-[#262626] bg-[#161616] shadow-xl">
          <div className="border-b border-[#262626] px-4 py-3">
            <p className="text-sm font-medium text-white">Recent activity</p>
          </div>

          {notifications.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-[#8b8b8b]">
              No activity yet — changes made by other team members will appear here in real time.
            </div>
          ) : (
            <ul className="max-h-64 overflow-y-auto">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  className="border-b border-[#262626] px-4 py-3 last:border-0"
                >
                  <p className="text-sm text-[#ededed]">{n.message}</p>
                  <p className="mt-0.5 text-xs text-[#8b8b8b]">
                    {new Date(n.timestamp).toLocaleTimeString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}