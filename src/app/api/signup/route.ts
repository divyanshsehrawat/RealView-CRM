import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const signupSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  organizationName: z.string().min(1, "Organization name is required"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const { name, email, password, organizationName } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Organization names are unique, so this lookup is unambiguous: if one
    // exists, join it as a Member; otherwise create a new org as its Admin.
    const existingOrg = await prisma.organization.findUnique({
      where: { name: organizationName },
    });

    const user = existingOrg
      ? await prisma.user.create({
          data: {
            name,
            email,
            passwordHash,
            role: "MEMBER",
            organizationId: existingOrg.id,
          },
        })
      : await prisma.user.create({
          data: {
            name,
            email,
            passwordHash,
            role: "ADMIN",
            organization: {
              create: { name: organizationName },
            },
          },
        });

    return NextResponse.json(
      { id: user.id, email: user.email, name: user.name },
      { status: 201 }
    );
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}