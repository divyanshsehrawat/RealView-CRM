import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ContactsClient from "./ContactsClient";
import RealtimePageWrapper, {
  NotificationBell,
} from "@/components/RealtimePageWrapper";

export default async function ContactsPage() {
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
      name: true,
      email: true,
      organization: { select: { name: true } },
    },
  });

  if (!user?.organizationId) {
    redirect("/login");
  }

  const isAdmin = user.role === "ADMIN";

  const contactsWhere = isAdmin
    ? { organizationId: user.organizationId }
    : { organizationId: user.organizationId, createdById: userId };

  const contacts = await prisma.contact.findMany({
    where: contactsWhere,
    orderBy: { createdAt: "desc" },
  });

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
              <h1 className="text-2xl font-semibold text-white">Contacts</h1>
              <p className="text-sm text-[#8b8b8b]">
                {user.organization?.name} · {contacts.length}{" "}
                {isAdmin ? "total" : "of yours"}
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

          <ContactsClient
            initialContacts={contacts.map((c) => ({
              id: c.id,
              name: c.name,
              email: c.email,
              phone: c.phone,
              company: c.company,
              source: c.source,
            }))}
            actorName={user.name ?? user.email ?? "Someone"}
          />
        </div>
      </div>
    </RealtimePageWrapper>
  );
}
