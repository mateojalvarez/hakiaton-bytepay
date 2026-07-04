import { prisma } from "@/lib/db";

export async function getDatasetId(datasetId?: string | null): Promise<string | null> {
  if (datasetId) return datasetId;

  const latest = await prisma.dataset.findFirst({
    orderBy: { createdAt: "desc" },
    select: { id: true }
  });

  return latest?.id ?? null;
}

export async function getAccountLookup(datasetId: string, accountIds: string[]) {
  const accounts = await prisma.account.findMany({
    where: {
      datasetId,
      accountId: { in: [...new Set(accountIds)] }
    }
  });

  return new Map(accounts.map((account) => [account.accountId, account]));
}
