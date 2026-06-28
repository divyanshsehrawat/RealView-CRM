import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import TasksClient from "./TasksClient";
import RealtimePageWrapper, {
  NotificationBell,
} from "@/components/RealtimePageWrapper";

export default async function TasksPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userId = session.user.id as string;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      organizationId: true,
      role: true,
      organization: { select: { name: true } },
    },
  });

  if (!user?.organizationId) {
    redirect("/login");
  }

  const isAdmin = user.role === "ADMIN";

  // Members only see tasks assigned to them; admins see every task in the org.
  const tasksWhere = isAdmin
    ? { organizationId: user.organizationId }
    : { organizationId: user.organizationId, assignedToId: userId };

  const [tasks, contacts, deals] = await Promise.all([
    prisma.task.findMany({
      where: tasksWhere,
      orderBy: { dueDate: "asc" },
      include: {
        contact: { select: { id: true, name: true } },
        deal: { select: { id: true, title: true } },
      },
    }),
    prisma.contact.findMany({
      where: { organizationId: user.organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.deal.findMany({
      where: { organizationId: user.organizationId },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
  ]);

  return (
    <RealtimePageWrapper orgId={user.organizationId}>
      <div className="min-h-screen bg-[#0a0a0a] px-6 py-10">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="live-dot" />
                <span className="font-mono text-xs uppercase tracking-widest text-[#8b8b8b]">
                  RealView CRM
                </span>
              </div>
              <h1 className="text-2xl font-semibold text-white">Tasks</h1>
              <p className="text-sm text-[#8b8b8b]">
                {user.organization?.name} · {tasks.length}{" "}
                {isAdmin ? "total" : "assigned to you"}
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

          <TasksClient
            initialTasks={tasks.map((t) => ({
              id: t.id,
              title: t.title,
              dueDate: t.dueDate.toISOString(),
              completed: t.completed,
              contactName: t.contact?.name ?? null,
              dealTitle: t.deal?.title ?? null,
            }))}
            contacts={contacts}
            deals={deals}
          />
        </div>
      </div>
    </RealtimePageWrapper>
  );
}