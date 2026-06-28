"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";

const messageSchema = z.object({
  content: z.string().min(1).max(2000),
});

export async function sendMessage(formData: FormData) {
  const { userId, orgId } = await getSessionContext();

  const parsed = messageSchema.safeParse({
    content: formData.get("content"),
  });

  if (!parsed.success) {
    return { error: "Message can't be empty." };
  }

  const message = await prisma.message.create({
    data: {
      content: parsed.data.content,
      organizationId: orgId,
      senderId: userId,
    },
    include: {
      sender: { select: { name: true, email: true } },
    },
  });

  revalidatePath("/chat");

  return {
    success: true,
    message: {
      id: message.id,
      content: message.content,
      createdAt: message.createdAt.toISOString(),
      senderId: message.senderId,
      senderName: message.sender.name ?? message.sender.email,
    },
  };
}