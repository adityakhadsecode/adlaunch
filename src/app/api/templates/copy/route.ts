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

    let templates = await prisma.adCopyTemplate.findMany({
      where: { teamId: membership.teamId },
    });

    // Provide default template if none exist in DB
    if (templates.length === 0) {
      templates = [
        {
          id: "copy_tmpl_1",
          teamId: membership.teamId,
          name: "Black Friday High Hook Template",
          primaryTextVariants: [
            "🚨 BLACK FRIDAY IS LIVE! Get up to 50% off all bestsellers. Free shipping included. Don't wait, stock is extremely limited!",
          ],
          headlineVariants: ["50% OFF Bestsellers - BF Live!"],
          descriptionVariants: ["Stock is limited, buy today"],
          callToAction: "SHOP_NOW",
          isAIGenerated: false,
          performanceTags: ["high-converting"],
          createdAt: new Date(),
        },
        {
          id: "copy_tmpl_2",
          teamId: membership.teamId,
          name: "Lead Gen Social Proof Template",
          primaryTextVariants: [
            "Over 10,000+ businesses use AdLaunch to speed up Meta campaign creation. Sign up for a free audit and optimize your CPC today.",
          ],
          headlineVariants: ["Free Ad Audits - 10,000+ Teams"],
          descriptionVariants: ["Optimize your campaign structure"],
          callToAction: "SIGN_UP",
          isAIGenerated: false,
          performanceTags: ["b2b"],
          createdAt: new Date(),
        },
      ];
    }

    return NextResponse.json({ templates }, { status: 200 });
  } catch (error) {
    console.error("Fetch copy templates error:", error);
    return NextResponse.json(
      { message: "An unexpected error occurred while fetching copy templates" },
      { status: 500 }
    );
  }
}
