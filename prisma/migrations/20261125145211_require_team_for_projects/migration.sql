/*
  Warnings:

  - Made the column `teamId` on table `Project` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Project" ALTER COLUMN "teamId" SET NOT NULL;
