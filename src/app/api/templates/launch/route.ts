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

    let templates = await prisma.launchTemplate.findMany({
      where: { teamId: membership.teamId },
    });

    // Fallback template for dev testing
    if (templates.length === 0) {
      templates = [
        {
          id: "default_tmpl_id",
          teamId: membership.teamId,
          adAccountId: "act_1010203040",
          name: "Sales / Conversions Template",
          defaultObjective: "OUTCOME_SALES",
          defaultBudgetType: "DAILY",
          defaultBudgetAmount: 50.0,
          defaultCta: "SHOP_NOW",
          defaultTargeting: {},
          defaultPlacements: [],
          defaultPixelId: null,
          defaultAttribution: null,
        },
        {
          id: "lead_tmpl_id",
          teamId: membership.teamId,
          adAccountId: "act_1010203040",
          name: "Leads Generator Template",
          defaultObjective: "OUTCOME_LEADS",
          defaultBudgetType: "DAILY",
          defaultBudgetAmount: 100.0,
          defaultCta: "SIGN_UP",
          defaultTargeting: {},
          defaultPlacements: [],
          defaultPixelId: null,
          defaultAttribution: null,
        },
      ] as any;
    }

    return NextResponse.json({ templates }, { status: 200 });
  } catch (error) {
    console.error("Fetch launch templates error:", error);
    return NextResponse.json(
      { message: "An unexpected error occurred while fetching templates" },
      { status: 500 }
    );
  }
}
