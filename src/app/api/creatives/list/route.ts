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

    const assets = await prisma.creativeAsset.findMany({
      where: { teamId: membership.teamId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ assets }, { status: 200 });
  } catch (error) {
    console.error("Fetch creatives error:", error);
    return NextResponse.json(
      { message: "An unexpected error occurred while fetching creative assets" },
      { status: 500 }
    );
  }
}
