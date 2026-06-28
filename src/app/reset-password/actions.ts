"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function resetPassword(formData: FormData) {
  const token = formData.get("token") as string;
  const password = formData.get("password") as string;

  if (!token) {
    return { error: "Missing reset token." };
  }

  if (!password || password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

const resetToken = await prisma.passwordResetTokens.findUnique({
    where: { token },
  });

  if (
    !resetToken ||
    resetToken.used ||
    resetToken.expires.getTime() < Date.now()
  ) {
    return { error: "This reset link is invalid or has expired." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetTokens.update({
      where: { id: resetToken.id },
      data: { used: true },
    }),
  ]);

  return { success: true };
}