import { seedSweetCrumbsData } from "../src/lib/demo-template";
import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Seeding Sweet Crumbs Bakery demo business...");
  const biz = await seedSweetCrumbsData();
  console.log(`Seed complete: ${biz.name} (${biz.slug})`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
