"use client";

import RealtimeProvider from "./RealtimeProvider";
import NotificationBell from "./NotificationBell";

export default function RealtimePageWrapper({
  orgId,
  children,
}: {
  orgId: string;
  children: React.ReactNode;
}) {
  return <RealtimeProvider orgId={orgId}>{children}</RealtimeProvider>;
}

export { NotificationBell };