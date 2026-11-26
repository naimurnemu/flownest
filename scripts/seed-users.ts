import 'dotenv/config';

import * as bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const adapter = new PrismaPg({
  connectionString: process.env.PRISMA_DB_CONNECTION_STRING,
});

const prisma = new PrismaClient({ adapter });

interface SeedAccount {
  roleName: 'admin' | 'manager' | 'member';
  fullName: string;
  email: string;
  password: string;
}

const seedAccounts: SeedAccount[] = [
  {
    roleName: 'admin',
    fullName: 'System Admin',
    email: process.env.SEED_ADMIN_EMAIL ?? 'admin@flownest.com',
    password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345',
  },
  {
    roleName: 'manager',
    fullName: 'Project Manager',
    email: process.env.SEED_MANAGER_EMAIL ?? 'manager@flownest.com',
    password: process.env.SEED_MANAGER_PASSWORD ?? 'Manager@12345',
  },
  {
    roleName: 'member',
    fullName: 'Team Member',
    email: process.env.SEED_USER_EMAIL ?? 'user@flownest.com',
    password: process.env.SEED_USER_PASSWORD ?? 'User@12345',
  },
];

async function main() {
  const results: Array<{ role: string; email: string; password: string }> = [];

  for (const account of seedAccounts) {
    const role = await prisma.role.upsert({
      where: { name: account.roleName },
      update: {},
      create: { name: account.roleName },
    });

    const passwordHash = await bcrypt.hash(account.password, 12);

    const user = await prisma.user.upsert({
      where: { email: account.email },
      update: {
        fullName: account.fullName,
        passwordHash,
        roleId: role.id,
        isActive: true,
      },
      create: {
        email: account.email,
        fullName: account.fullName,
        passwordHash,
        roleId: role.id,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        role: { select: { name: true } },
      },
    });

    results.push({
      role: user.role.name,
      email: user.email,
      password: account.password,
    });
  }

  console.log('Seeded user accounts successfully:');
  console.table(results);
}

main()
  .catch((error) => {
    console.error('Failed to seed user accounts:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
