import { prisma } from "@/lib/prisma";

type LogActivityInput = {
  type:
    | "CONTACT_CREATED"
    | "CONTACT_UPDATED"
    | "CONTACT_DELETED"
    | "DEAL_CREATED"
    | "DEAL_UPDATED"
    | "DEAL_STAGE_CHANGED"
    | "DEAL_DELETED"
    | "TASK_CREATED"
    | "TASK_COMPLETED"
    | "TASK_DELETED";
  content: string;
  organizationId: string;
  createdById: string;
  contactId?: string;
  dealId?: string;
  taskId?: string;
};

/**
 * Records an entry in the activity feed. Called after a successful
 * create/update/delete so the org has a real audit trail of who did what.
 * Failures here are logged but never thrown — a broken activity log should
 * never block the actual mutation it's describing.
 */
export async function logActivity(input: LogActivityInput) {
  try {
    await prisma.activity.create({
      data: {
        type: input.type,
        content: input.content,
        organizationId: input.organizationId,
        createdById: input.createdById,
        contactId: input.contactId ?? null,
        dealId: input.dealId ?? null,
        taskId: input.taskId ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to log activity:", err);
  }
}