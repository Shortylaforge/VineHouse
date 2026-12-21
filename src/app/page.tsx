import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ConfiguratorClient } from "@/components/configurator/ConfiguratorClient";

export default async function HomePage() {
  const user = await getSessionUser();
  let stockCount = 0;

  if (user) {
    const agg = await prisma.corkItem.aggregate({
      where: user.role === "admin" ? {} : { userId: user.id },
      _sum: { quantity: true },
    });
    stockCount = agg._sum.quantity ?? 0;
  }

  return <ConfiguratorClient user={user} stockCount={stockCount} />;
}
