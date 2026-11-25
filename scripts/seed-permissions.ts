import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const adapter = new PrismaPg({
  connectionString: process.env.PRISMA_DB_CONNECTION_STRING,
});

const prisma = new PrismaClient({ adapter });

const permissionDefinitions = [
  'teams:create',
  'teams:manage',
  'teams:read',
  'users:search_by_email',
  'projects:create',
  'projects:read',
  'projects:update',
  'projects:delete',
  'tasks:create',
  'tasks:read',
  'tasks:update',
  'tasks:delete',
  'tasks:comment',
  'users:read',
  'users:manage',
  'roles:manage',
];

const roleDefinations: Record<string, string[]> = {
  admin: permissionDefinitions,

  manager: [
    'teams:create',
    'teams:manage',
    'teams:read',
    'users:search_by_email',
    'projects:create',
    'projects:read',
    'projects:update',
    'tasks:create',
    'tasks:read',
    'tasks:update',
    'tasks:delete',
    'tasks:comment',
  ],
  member: [
    'projects:read',
    'tasks:create',
    'tasks:read',
    'tasks:update',
    'tasks:comment',
  ],
};

async function main() {
  for (const code of permissionDefinitions) {
    await prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code },
    });
  }

  for (const [roleName, permissionCodes] of Object.entries(roleDefinations)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName },
    });

    const permissions = await prisma.permission.findMany({
      where: { code: { in: permissionCodes } },
      select: { id: true },
    });

    await prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({
        where: { roleId: role.id },
      });

      if (permissions.length) {
        await tx.rolePermission.createMany({
          data: permissions.map((permission) => ({
            roleId: role.id,
            permissionId: permission.id,
          })),
          skipDuplicates: true,
        });
      }
    });
  }

  console.log('Roles and permissions seeded successfully.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
