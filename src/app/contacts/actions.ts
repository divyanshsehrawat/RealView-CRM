"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

const LEAD_SOURCES = ["WEBSITE", "REFERRAL", "ADS", "COLD_OUTREACH", "OTHER"] as const;

const contactSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email").or(z.literal("")).optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  source: z.enum(LEAD_SOURCES).optional(),
});

export async function createContact(formData: FormData) {
  const { orgId, userId } = await getSessionContext();

  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    company: formData.get("company"),
    source: formData.get("source") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const contact = await prisma.contact.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      company: parsed.data.company || null,
      source: parsed.data.source ?? "OTHER",
      organizationId: orgId,
      createdById: userId,
    },
  });

  await logActivity({
    type: "CONTACT_CREATED",
    content: `Added contact "${contact.name}"`,
    organizationId: orgId,
    createdById: userId,
    contactId: contact.id,
  });

  revalidatePath("/contacts");
  return { success: true, id: contact.id };
}

export async function updateContact(id: string, formData: FormData) {
  const { orgId, userId, isAdmin } = await getSessionContext();

  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    company: formData.get("company"),
    source: formData.get("source") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const where = isAdmin
    ? { id, organizationId: orgId }
    : { id, organizationId: orgId, createdById: userId };

  const result = await prisma.contact.updateMany({
    where,
    data: {
      name: parsed.data.name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      company: parsed.data.company || null,
      source: parsed.data.source ?? "OTHER",
    },
  });

  if (result.count === 0) {
    return { error: "You don't have permission to edit this contact." };
  }

  await logActivity({
    type: "CONTACT_UPDATED",
    content: `Updated contact "${parsed.data.name}"`,
    organizationId: orgId,
    createdById: userId,
    contactId: id,
  });

  revalidatePath("/contacts");
  return { success: true };
}

export async function deleteContact(id: string) {
  const { orgId, userId, isAdmin } = await getSessionContext();

  const existing = await prisma.contact.findUnique({
    where: { id },
    select: { name: true },
  });

  const where = isAdmin
    ? { id, organizationId: orgId }
    : { id, organizationId: orgId, createdById: userId };

  const result = await prisma.contact.deleteMany({ where });

  if (result.count === 0) {
    return { error: "You don't have permission to delete this contact." };
  }

  await logActivity({
    type: "CONTACT_DELETED",
    content: `Deleted contact "${existing?.name ?? "Unknown"}"`,
    organizationId: orgId,
    createdById: userId,
  });

  revalidatePath("/contacts");
  return { success: true };
}

export async function importContacts(
  rows: { name: string; email?: string; phone?: string; company?: string; source?: string }[]
) {
  const { orgId, userId } = await getSessionContext();

  const validSources = ["WEBSITE", "REFERRAL", "ADS", "COLD_OUTREACH", "OTHER"];

  // Get all existing emails in this org to prevent duplicates
  const existingContacts = await prisma.contact.findMany({
    where: { organizationId: orgId },
    select: { email: true },
  });
  const existingEmails = new Set(
    existingContacts.map((c) => c.email?.toLowerCase()).filter(Boolean)
  );

  const data = rows
    .filter((r) => r.name?.trim())
    .filter((r) => {
      if (!r.email?.trim()) return true;
      return !existingEmails.has(r.email.trim().toLowerCase());
    })
    .map((r) => ({
      name: r.name.trim(),
      email: r.email?.trim() || null,
      phone: r.phone?.trim() || null,
      company: r.company?.trim() || null,
      source: validSources.includes((r.source ?? "").toUpperCase())
        ? (r.source!.toUpperCase() as "WEBSITE" | "REFERRAL" | "ADS" | "COLD_OUTREACH" | "OTHER")
        : ("OTHER" as const),
      organizationId: orgId,
      createdById: userId,
    }));

  if (data.length === 0) {
    return { error: "No new contacts to import. All emails already exist or no valid rows found.", count: 0 };
  }

  const created = await prisma.contact.createMany({ data, skipDuplicates: true });

  await logActivity({
    type: "CONTACT_CREATED",
    content: `Imported ${created.count} contacts from CSV`,
    organizationId: orgId,
    createdById: userId,
  });

  const newContacts = await prisma.contact.findMany({
    where: {
      organizationId: orgId,
      email: { in: data.map((d) => d.email).filter(Boolean) as string[] },
    },
    select: { id: true, name: true, email: true, phone: true, company: true, source: true },
    orderBy: { createdAt: "desc" },
    take: created.count,
  });

  revalidatePath("/contacts");
  return { success: true, count: created.count, contacts: newContacts };
}