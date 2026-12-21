import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@corknest.de").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? "ChangeMe123!";
  const adminName = process.env.ADMIN_NAME ?? "CorkNest Admin";

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: "admin",
      isActive: true,
      deletedAt: null,
    },
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash,
      role: "admin",
      isActive: true,
      onboarded: true,
    },
  });

  // Beispiel-Korken für den Admin-Account (nur wenn noch keine vorhanden sind)
  const existingCorks = await prisma.corkItem.count({ where: { userId: admin.id } });
  if (existingCorks === 0) {
    await prisma.corkItem.createMany({
      data: [
        {
          userId: admin.id,
          winery: "Marqués de Riscal (Rioja)",
          vintage: 2019,
          quantity: 28,
          variant: "natural",
          notes: "Klassischer Naturkork, feinporig",
        },
        {
          userId: admin.id,
          winery: "Weingut Dr. Loosen (Mosel)",
          vintage: 2021,
          quantity: 22,
          variant: "aged",
          notes: "Leicht gedunkelt durch Kellerlagerung",
        },
        {
          userId: admin.id,
          winery: "Château Margaux",
          vintage: 2016,
          quantity: 14,
          variant: "dark",
          notes: "Tiefrot gefärbte Unterseite",
        },
      ],
    });
  }

  console.log(`Seed abgeschlossen. Admin-Account bereit: ${admin.email}`);
}

main()
  .catch((err) => {
    console.error("Fehler beim Seeden:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
