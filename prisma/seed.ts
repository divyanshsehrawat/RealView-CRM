/**
 * Optional dev convenience script — run manually with `npm run db:seed`.
 * This is NOT used by the app at runtime; the app always reads from Postgres
 * directly. This script just inserts one real row into your real database
 * so you have something to look at on first run.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const org = await prisma.organization.upsert({
    where: { id: "seed-org-1" },
    update: {},
    create: { id: "seed-org-1", name: "Demo Organization" },
  });

  const user = await prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: {},
    create: {
      email: "admin@demo.com",
      name: "Demo Admin",
      passwordHash,
      role: "ADMIN",
      organizationId: org.id,
    },
  });

  const contact = await prisma.contact.upsert({
    where: { id: "seed-contact-1" },
    update: {},
    create: {
      id: "seed-contact-1",
      name: "Alex Rivera",
      email: "alex@example.com",
      company: "Rivera Co",
      organizationId: org.id,
    },
  });

  await prisma.deal.upsert({
    where: { id: "seed-deal-1" },
    update: {},
    create: {
      id: "seed-deal-1",
      title: "Initial contract",
      value: 5000,
      stage: "QUALIFIED",
      organizationId: org.id,
      contactId: contact.id,
      ownerId: user.id,
    },
  });

  console.log("Seed complete. Login with admin@demo.com / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
