import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import TeamClient from "./TeamClient";
import RealtimePageWrapper, {
  NotificationBell,
} from "@/components/RealtimePageWrapper";

export default async function TeamPage() {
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

  // Only admins can view the team management page.
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const members = await prisma.user.findMany({
    where: { organizationId: user.organizationId },
    select: { id: true, name: true, email: true, role: true },
    orderBy: { name: "asc" },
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
              <h1 className="text-2xl font-semibold text-white">Team</h1>
              <p className="text-sm text-[#8b8b8b]">
                {user.organization?.name} · {members.length} members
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

          <TeamClient members={members} currentUserId={userId} />
        </div>
      </div>
    </RealtimePageWrapper>
  );
}