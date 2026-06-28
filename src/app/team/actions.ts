"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";

export async function setUserRole(targetUserId: string, role: "ADMIN" | "MEMBER") {
  const { orgId, userId, isAdmin } = await getSessionContext();

  if (!isAdmin) {
    return { error: "Only admins can change roles." };
  }

  if (targetUserId === userId && role === "MEMBER") {
    return { error: "You can't demote yourself." };
  }

  const result = await prisma.user.updateMany({
    where: { id: targetUserId, organizationId: orgId },
    data: { role },
  });

  if (result.count === 0) {
    return { error: "User not found in your organization." };
  }

  revalidatePath("/team");
  return { success: true };
}