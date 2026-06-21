import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const onboardingSchema = z.object({
  selectedAccounts: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
    })
  ),
  namingRule: z.string(),
  launchTemplate: z.object({
    objective: z.string(),
    budgetType: z.string(),
    budgetAmount: z.number(),
    cta: z.string(),
  }),
});

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = onboardingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { selectedAccounts, namingRule, launchTemplate } = parsed.data;

    // Fetch user's team workspace
    const membership = await prisma.teamMember.findFirst({
      where: { userId: session.user.id },
      include: { team: true },
    });

    if (!membership) {
      return NextResponse.json(
        { message: "No team workspace found for this user" },
        { status: 404 }
      );
    }

    const teamId = membership.teamId;

    // Perform database writes in a transaction
    await prisma.$transaction(async (tx) => {
      // 1. Create AdAccount records
      for (const acc of selectedAccounts) {
        await tx.adAccount.upsert({
          where: { id: acc.id },
          update: {
            name: acc.name,
            teamId,
          },
          create: {
            id: acc.id,
            teamId,
            name: acc.name,
            currency: "USD",
            timezone: "America/New_York",
            status: 1,
            linkedPages: [],
            linkedPixels: [],
          },
        });
      }

      // 2. Create Naming Rules
      await tx.namingRule.createMany({
        data: [
          { teamId, level: "campaign", patternTemplate: namingRule },
          { teamId, level: "adset", patternTemplate: namingRule },
          { teamId, level: "ad", patternTemplate: namingRule },
        ],
      });

      // 3. Create Launch Template
      if (selectedAccounts.length > 0) {
        const firstAccount = selectedAccounts[0];
        await tx.launchTemplate.create({
          data: {
            teamId,
            adAccountId: firstAccount.id,
            name: "Default Dynamic Campaign Settings",
            defaultObjective: launchTemplate.objective,
            defaultBudgetType: launchTemplate.budgetType,
            defaultBudgetAmount: launchTemplate.budgetAmount,
            defaultTargeting: {
              geo_locations: { countries: ["US"] },
              age_min: 18,
              age_max: 65,
              genders: [1, 2],
            },
            defaultPlacements: ["facebook_feed", "instagram_feed", "instagram_stories", "facebook_stories"],
            defaultCta: launchTemplate.cta,
          },
        });
      }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Onboarding save error:", error);
    return NextResponse.json(
      { message: "An unexpected error occurred while saving onboarding settings" },
      { status: 500 }
    );
  }
}
