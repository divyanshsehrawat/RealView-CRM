"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

const STAGES = ["LEAD", "QUALIFIED", "PROPOSAL", "WON", "LOST"] as const;

const dealSchema = z.object({
  title: z.string().min(1, "Title is required"),
  value: z.coerce.number().min(0, "Value must be 0 or more"),
  contactId: z.string().optional(),
});

export async function createDeal(formData: FormData) {
  const { userId, orgId } = await getSessionContext();

  const rawContactId = formData.get("contactId");
  const parsed = dealSchema.safeParse({
    title: formData.get("title"),
    value: formData.get("value"),
    contactId: rawContactId ? String(rawContactId) : undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const deal = await prisma.deal.create({
    data: {
      title: parsed.data.title,
      value: parsed.data.value,
      stage: "LEAD",
      organizationId: orgId,
      ownerId: userId,
      contactId: parsed.data.contactId || null,
    },
  });

  await logActivity({
    type: "DEAL_CREATED",
    content: `Created deal "${deal.title}"`,
    organizationId: orgId,
    createdById: userId,
    dealId: deal.id,
  });

  revalidatePath("/deals");
  return { success: true, id: deal.id };
}

export async function updateDeal(id: string, formData: FormData) {
  const { orgId, userId, isAdmin } = await getSessionContext();

  const rawContactId = formData.get("contactId");
  const parsed = dealSchema.safeParse({
    title: formData.get("title"),
    value: formData.get("value"),
    contactId: rawContactId ? String(rawContactId) : undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const where = isAdmin
    ? { id, organizationId: orgId }
    : { id, organizationId: orgId, ownerId: userId };

  const result = await prisma.deal.updateMany({
    where,
    data: {
      title: parsed.data.title,
      value: parsed.data.value,
      contactId: parsed.data.contactId || null,
    },
  });

  if (result.count === 0) {
    return { error: "You don't have permission to edit this deal." };
  }

  await logActivity({
    type: "DEAL_UPDATED",
    content: `Updated deal "${parsed.data.title}"`,
    organizationId: orgId,
    createdById: userId,
    dealId: id,
  });

  revalidatePath("/deals");
  return { success: true };
}

export async function updateDealStage(id: string, stage: string) {
  const { orgId, userId, isAdmin } = await getSessionContext();

  if (!STAGES.includes(stage as (typeof STAGES)[number])) {
    return { error: "Invalid stage" };
  }

  const where = isAdmin
    ? { id, organizationId: orgId }
    : { id, organizationId: orgId, ownerId: userId };

  const result = await prisma.deal.updateMany({
    where,
    data: { stage: stage as (typeof STAGES)[number] },
  });

  if (result.count === 0) {
    return { error: "You don't have permission to move this deal." };
  }

  const deal = await prisma.deal.findUnique({ where: { id }, select: { title: true } });

  await logActivity({
    type: "DEAL_STAGE_CHANGED",
    content: `Moved deal "${deal?.title ?? "Unknown"}" to ${stage.toLowerCase()}`,
    organizationId: orgId,
    createdById: userId,
    dealId: id,
  });

  revalidatePath("/deals");
  return { success: true };
}

export async function deleteDeal(id: string) {
  const { orgId, userId, isAdmin } = await getSessionContext();

  const existing = await prisma.deal.findUnique({
    where: { id },
    select: { title: true },
  });

  const where = isAdmin
    ? { id, organizationId: orgId }
    : { id, organizationId: orgId, ownerId: userId };

  const result = await prisma.deal.deleteMany({ where });

  if (result.count === 0) {
    return { error: "You don't have permission to delete this deal." };
  }

  await logActivity({
    type: "DEAL_DELETED",
    content: `Deleted deal "${existing?.title ?? "Unknown"}"`,
    organizationId: orgId,
    createdById: userId,
  });

  revalidatePath("/deals");
  return { success: true };
}
