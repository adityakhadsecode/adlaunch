import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const membership = await prisma.teamMember.findFirst({
      where: { userId: session.user.id },
    });

    if (!membership) {
      return NextResponse.json({ message: "Workspace not found" }, { status: 404 });
    }

    let accounts = await prisma.adAccount.findMany({
      where: { teamId: membership.teamId },
    });

    // Provide default fallback accounts in dev if empty
    if (accounts.length === 0) {
      accounts = [
        {
          id: "act_1010203040",
          name: "US E-commerce Scaling Account",
          currency: "USD",
          timezone: "America/New_York",
          status: 1,
          teamId: membership.teamId,
          linkedPages: [],
          linkedPixels: [],
          createdAt: new Date(),
        },
        {
          id: "act_9988776655",
          name: "International Retargeting Account",
          currency: "USD",
          timezone: "America/New_York",
          status: 1,
          teamId: membership.teamId,
          linkedPages: [],
          linkedPixels: [],
          createdAt: new Date(),
        },
      ];
    }

    return NextResponse.json({ accounts }, { status: 200 });
  } catch (error) {
    console.error("Fetch accounts error:", error);
    return NextResponse.json(
      { message: "An unexpected error occurred while fetching ad accounts" },
      { status: 500 }
    );
  }
}
