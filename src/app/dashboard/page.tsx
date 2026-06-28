import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SignOutButton from "@/components/SignOutButton";
import RealtimePageWrapper, {
  NotificationBell,
} from "@/components/RealtimePageWrapper";

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userId = session.user.id as string;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { organization: true },
  });

  if (!user?.organizationId) {
    redirect("/login");
  }

  const isAdmin = user.role === "ADMIN";

  const contactsWhere = isAdmin
    ? { organizationId: user.organizationId }
    : { organizationId: user.organizationId, createdById: userId };
  const dealsBaseWhere = isAdmin
    ? { organizationId: user.organizationId }
    : { organizationId: user.organizationId, ownerId: userId };

  const [contactCount, dealCount, openDeals] = await Promise.all([
    prisma.contact.count({ where: contactsWhere }),
    prisma.deal.count({ where: dealsBaseWhere }),
    prisma.deal.count({
      where: {
        ...dealsBaseWhere,
        stage: { in: ["LEAD", "QUALIFIED", "PROPOSAL"] },
      },
    }),
  ]);

  return (
    <RealtimePageWrapper orgId={user.organizationId}>
      <div className="min-h-screen bg-[#0a0a0a] px-6 py-10">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="live-dot" />
                <span className="font-mono text-xs uppercase tracking-widest text-[#8b8b8b]">
                  RealView CRM
                </span>
              </div>
              <h1 className="text-2xl font-semibold text-white">
                {user.organization?.name}
              </h1>
              <p className="flex items-center gap-2 text-sm text-[#8b8b8b]">
                Signed in as {user.name ?? user.email}
                <span
                  className="rounded-full px-2 py-0.5 text-xs font-medium"
                  style={{
                    backgroundColor: isAdmin
                      ? "rgba(99, 102, 241, 0.15)"
                      : "rgba(139, 139, 139, 0.15)",
                    color: isAdmin ? "#818cf8" : "#8b8b8b",
                  }}
                >
                  {isAdmin ? "Admin" : "Member"}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <NotificationBell />
              <SignOutButton />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Link href="/contacts">
              <StatCard label="Total contacts" value={contactCount} />
            </Link>
            <Link href="/deals">
              <StatCard label="Total deals" value={dealCount} />
            </Link>
            <Link href="/deals">
              <StatCard label="Open deals" value={openDeals} />
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/contacts"
              className="inline-block rounded-md bg-[#6366f1] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#818cf8]"
            >
              Manage contacts →
            </Link>
            <Link
              href="/deals"
              className="inline-block rounded-md border border-[#262626] bg-[#161616] px-4 py-2 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
            >
              View deal pipeline →
            </Link>
            <Link
              href="/analytics"
              className="inline-block rounded-md border border-[#262626] bg-[#161616] px-4 py-2 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
            >
              View analytics →
            </Link>
            <Link
              href="/tasks"
              className="inline-block rounded-md border border-[#262626] bg-[#161616] px-4 py-2 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
            >
              View tasks →
            </Link>
            <Link
              href="/chat"
              className="inline-block rounded-md border border-[#262626] bg-[#161616] px-4 py-2 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
            >
              Team chat →
            </Link>
            {isAdmin && (
              <Link
                href="/team"
                className="inline-block rounded-md border border-[#262626] bg-[#161616] px-4 py-2 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
              >
                Manage team →
              </Link>
            )}
          </div>

          <div className="mt-10 rounded-lg border border-dashed border-[#262626] bg-[#161616] p-6 text-sm text-[#8b8b8b]">
            {isAdmin
              ? "You are an admin. You can see and manage everyone contacts, deals, and tasks across the organization."
              : "You are a member. You see and manage your own contacts, deals, and tasks. Ask an admin if you need access to someone else records."}
          </div>
        </div>
      </div>
    </RealtimePageWrapper>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-[#262626] bg-[#161616] p-5 transition-colors hover:bg-[#1c1c1c]">
      <p className="text-sm text-[#8b8b8b]">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-white">{value}</p>
    </div>
  );
}
