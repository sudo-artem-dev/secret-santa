-- AlterTable
ALTER TABLE "Family" ADD COLUMN     "previousId" TEXT;

-- CreateTable
CREATE TABLE "Interest" (
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Interest_pkey" PRIMARY KEY ("key")
);
