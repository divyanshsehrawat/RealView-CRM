import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type SessionContext = {
  userId: string;
  orgId: string;
  role: "ADMIN" | "MEMBER";
  isAdmin: boolean;
};

/**
 * Loads the current user's session context: their id, organization,
 * and role. Throws if not authenticated or not part of an organization.
 */
export async function getSessionContext(): Promise<SessionContext> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Not authenticated");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id as string },
    select: { organizationId: true, role: true },
  });

  if (!user?.organizationId) {
    throw new Error("No organization found for this user");
  }

  return {
    userId: session.user.id as string,
    orgId: user.organizationId,
    role: user.role,
    isAdmin: user.role === "ADMIN",
  };
}
