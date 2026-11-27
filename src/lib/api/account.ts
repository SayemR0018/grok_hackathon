import type { User } from "@/lib/local/models";
import { prisma } from "@/lib/db";

export async function resetUserAccount(user: User) {
  return prisma.$transaction(async (tx) => {
    const apiCalls = await tx.stay22ApiCall.findMany({
      where: { userId: user.id },
      select: { id: true },
    });
    const apiCallIds = apiCalls.map((call: { id: string }) => call.id);

    await tx.duel.deleteMany({
      where: {
        OR: [{ player1Id: user.id }, { player2Id: user.id }],
      },
    });
    await tx.savedCard.deleteMany({ where: { userId: user.id } });
    await tx.tournament.deleteMany({ where: { userId: user.id } });
    await tx.packOpen.deleteMany({ where: { userId: user.id } });
    await tx.cityPackClaim.deleteMany({ where: { userId: user.id } });
    await tx.coinPurchase.deleteMany({ where: { userId: user.id } });

    if (apiCallIds.length > 0) {
      await tx.hotelSnapshot.deleteMany({
        where: { sourceApiCallId: { in: apiCallIds } },
      });
    }
    if (apiCallIds.length > 0) {
      await tx.stay22ApiCall.deleteMany({
        where: { id: { in: apiCallIds } },
      });
    }

    await tx.user.delete({ where: { id: user.id } });
    return { ok: true };
  });
}
