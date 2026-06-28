"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

const taskSchema = z.object({
  title: z.string().min(1, "Title is required"),
  dueDate: z.string().min(1, "Due date is required"),
  contactId: z.string().optional(),
  dealId: z.string().optional(),
});

export async function createTask(formData: FormData) {
  const { userId, orgId } = await getSessionContext();

  const parsed = taskSchema.safeParse({
    title: formData.get("title"),
    dueDate: formData.get("dueDate"),
    contactId: formData.get("contactId") || undefined,
    dealId: formData.get("dealId") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const task = await prisma.task.create({
    data: {
      title: parsed.data.title,
      dueDate: new Date(parsed.data.dueDate),
      organizationId: orgId,
      assignedToId: userId,
      contactId: parsed.data.contactId || null,
      dealId: parsed.data.dealId || null,
    },
  });

  await logActivity({
    type: "TASK_CREATED",
    content: `Created task "${task.title}"`,
    organizationId: orgId,
    createdById: userId,
    taskId: task.id,
  });

  revalidatePath("/tasks");
  return { success: true };
}

export async function toggleTask(id: string, completed: boolean) {
  const { orgId, userId } = await getSessionContext();

  // Marking complete is collaborative — any org member can toggle any task.
  const result = await prisma.task.updateMany({
    where: { id, organizationId: orgId },
    data: { completed },
  });

  if (result.count > 0 && completed) {
    const task = await prisma.task.findUnique({ where: { id }, select: { title: true } });
    await logActivity({
      type: "TASK_COMPLETED",
      content: `Completed task "${task?.title ?? "Unknown"}"`,
      organizationId: orgId,
      createdById: userId,
      taskId: id,
    });
  }

  revalidatePath("/tasks");
  return { success: true };
}

export async function deleteTask(id: string) {
  const { orgId, userId, isAdmin } = await getSessionContext();

  const existing = await prisma.task.findUnique({
    where: { id },
    select: { title: true },
  });

  // Deleting is more destructive — only the assignee or an admin can do it.
  const where = isAdmin
    ? { id, organizationId: orgId }
    : { id, organizationId: orgId, assignedToId: userId };

  const result = await prisma.task.deleteMany({ where });

  if (result.count === 0) {
    return { error: "You don't have permission to delete this task." };
  }

  await logActivity({
    type: "TASK_DELETED",
    content: `Deleted task "${existing?.title ?? "Unknown"}"`,
    organizationId: orgId,
    createdById: userId,
  });

  revalidatePath("/tasks");
  return { success: true };
}