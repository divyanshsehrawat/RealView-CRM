import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import RealtimePageWrapper, {
  NotificationBell,
} from "@/components/RealtimePageWrapper";

const TYPE_META: Record<string, { label: string; color: string }> = {
  CONTACT_CREATED: { label: "Contact added", color: "#60a5fa" },
  CONTACT_UPDATED: { label: "Contact updated", color: "#a78bfa" },
  CONTACT_DELETED: { label: "Contact deleted", color: "#f87171" },
  DEAL_CREATED: { label: "Deal created", color: "#34d399" },
  DEAL_UPDATED: { label: "Deal updated", color: "#a78bfa" },
  DEAL_STAGE_CHANGED: { label: "Deal moved", color: "#fbbf24" },
  DEAL_DELETED: { label: "Deal deleted", color: "#f87171" },
  TASK_CREATED: { label: "Task created", color: "#60a5fa" },
  TASK_COMPLETED: { label: "Task completed", color: "#34d399" },
  TASK_DELETED: { label: "Task deleted", color: "#f87171" },
};

function timeAgo(date: Date) {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

export default async function ActivityPage() {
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

  const activities = await prisma.activity.findMany({
    where: { organizationId: user.organizationId },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { createdBy: { select: { name: true, email: true } } },
  });

  return (
    <RealtimePageWrapper orgId={user.organizationId}>
      <div className="min-h-screen bg-[#0a0a0a] px-6 py-10">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="live-dot" />
                <span className="font-mono text-xs uppercase tracking-widest text-[#8b8b8b]">
                  RealView CRM
                </span>
              </div>
              <h1 className="text-2xl font-semibold text-white">Activity</h1>
              <p className="text-sm text-[#8b8b8b]">
                {user.organization?.name} · last {activities.length} changes
              </p>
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

          {activities.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#262626] bg-[#161616] p-8 text-center text-sm text-[#8b8b8b]">
              No activity yet. Changes to contacts, deals, and tasks will show up here.
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#262626]">
              {activities.map((a, i) => {
                const meta = TYPE_META[a.type] ?? {
                  label: a.type,
                  color: "#8b8b8b",
                };
                return (
                  <div
                    key={a.id}
                    className={`flex items-start gap-3 bg-[#161616] px-5 py-4 ${
                      i !== activities.length - 1 ? "border-b border-[#262626]" : ""
                    }`}
                  >
                    <span
                      className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    <div className="flex-1">
                      <p className="text-sm text-[#ededed]">{a.content}</p>
                      <p className="mt-0.5 text-xs text-[#8b8b8b]">
                        {a.createdBy.name ?? a.createdBy.email} ·{" "}
                        {timeAgo(a.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </RealtimePageWrapper>
  );
}