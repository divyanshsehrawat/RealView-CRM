import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ChatClient from "./ChatClient";
import RealtimePageWrapper, {
  NotificationBell,
} from "@/components/RealtimePageWrapper";

export default async function ChatPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userId = session.user.id as string;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { organizationId: true, organization: { select: { name: true } } },
  });

  if (!user?.organizationId) {
    redirect("/login");
  }

  // Most recent 50 messages, oldest first for natural reading order.
  const messages = await prisma.message.findMany({
    where: { organizationId: user.organizationId, dealId: null },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { sender: { select: { name: true, email: true } } },
  });

  const orderedMessages = messages.reverse();

  return (
    <RealtimePageWrapper orgId={user.organizationId}>
      <div className="flex min-h-screen flex-col bg-[#0a0a0a] px-6 py-10">
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="live-dot" />
                <span className="font-mono text-xs uppercase tracking-widest text-[#8b8b8b]">
                  RealView CRM
                </span>
              </div>
              <h1 className="text-2xl font-semibold text-white">Team chat</h1>
              <p className="text-sm text-[#8b8b8b]">{user.organization?.name}</p>
            </div>
            <div className="flex items-center gap-3">
              <NotificationBell />
              <Link
                href="/dashboard"
                className="rounded-md border border-[#262626] bg-[#161616] px-3 py-1.5 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
              >
                ← Dashboard
              </Link>
            </div>
          </div>

          <ChatClient
            initialMessages={orderedMessages.map((m) => ({
              id: m.id,
              content: m.content,
              createdAt: m.createdAt.toISOString(),
              senderId: m.senderId,
              senderName: m.sender.name ?? m.sender.email,
            }))}
            currentUserId={userId}
          />
        </div>
      </div>
    </RealtimePageWrapper>
  );
}