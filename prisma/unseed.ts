import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.nomination.deleteMany({ where: { isTest: true } });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    process.stderr.write(`${String(err)}\n`);
    await prisma.$disconnect();
    process.exit(1);
  });
