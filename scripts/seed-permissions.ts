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
    'projects:delete',
    'tasks:create',
    'tasks:read',
    'tasks:update',
    'tasks:delete',
    'tasks:comment',
  ],
  member: [
    'teams:read',
    'projects:read',
    'tasks:create',
    'tasks:read',
    'tasks:update',
    'tasks:comment',
  ],
};

async function main() {
  await prisma.permission.createMany({
    data: permissionDefinitions.map((code) => ({ code })),
    skipDuplicates: true,
  });

  const allPermissions = await prisma.permission.findMany({
    where: { code: { in: permissionDefinitions } },
    select: { id: true, code: true },
  });
  const permissionIdByCode = new Map(
    allPermissions.map((p) => [p.code, p.id]),
  );

  for (const [roleName, permissionCodes] of Object.entries(roleDefinations)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName },
    });

    const permissionIds = permissionCodes
      .map((code) => permissionIdByCode.get(code))
      .filter((id): id is number => id !== undefined);

    await prisma.$transaction([
      prisma.rolePermission.deleteMany({
        where: { roleId: role.id },
      }),
      ...(permissionIds.length
        ? [
            prisma.rolePermission.createMany({
              data: permissionIds.map((permissionId) => ({
                roleId: role.id,
                permissionId,
              })),
              skipDuplicates: true,
            }),
          ]
        : []),
    ]);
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
