import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { resolveNamingPattern } from "@/lib/meta/naming-engine";
import { executeLaunchJob } from "@/lib/queue/launcher-worker";

export async function POST(req: Request) {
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

    const teamId = membership.teamId;
    const body = await req.json();

    const {
      adAccountId,
      objective,
      budgetType,
      budgetAmount,
      cta,
      creatives, // array of creative asset IDs
      primaryText,
      headline,
      destinationUrl,
      oneAdPerAdset,
      namingRule
    } = body;

    if (!creatives || creatives.length === 0) {
      return NextResponse.json({ message: "No creative assets selected" }, { status: 400 });
    }

    // 1. Create the LaunchJob
    const job = await prisma.launchJob.create({
      data: {
        teamId,
        mode: "quick",
        status: "QUEUED",
        createdById: session.user.id,
        totalAdsRequested: creatives.length,
        adsLaunched: 0,
        adsFailed: 0,
      },
    });

    // 2. Resolve naming patterns and create LaunchRows
    const dateStr = new Date().toISOString().split("T")[0];

    for (let i = 0; i < creatives.length; i++) {
      const creativeId = creatives[i];

      // Fetch creative to get name
      const creative = await prisma.creativeAsset.findUnique({
        where: { id: creativeId },
      });
      const creativeName = creative ? creative.s3Key.split(".")[0] : `creative_${i}`;

      const resolvedCampaignName = resolveNamingPattern(namingRule, {
        date: dateStr,
        campaignObjective: objective,
        creativeName,
        variant: `V${i + 1}`,
      });

      const resolvedAdSetName = `${resolvedCampaignName}_AdSet`;

      await prisma.launchRow.create({
        data: {
          launchJobId: job.id,
          creativeAssetId: creativeId,
          campaignName: resolvedCampaignName,
          adSetName: resolvedAdSetName,
          adSetId: adAccountId, // Storing target account ID temporarily in adSetId column to pass to worker
          primaryText,
          headline,
          cta,
          destinationUrl,
          oneAdPerAdset,
          status: "DRAFT",
        },
      });
    }

    // 3. Trigger asynchronous background runner execution (non-blocking)
    executeLaunchJob(job.id).catch((err) => {
      console.error(`Background job run trigger error: ${err.message}`);
    });

    return NextResponse.json({ success: true, jobId: job.id }, { status: 200 });
  } catch (error) {
    console.error("Quick launch execution error:", error);
    return NextResponse.json(
      { message: "An unexpected error occurred while launching campaign" },
      { status: 500 }
    );
  }
}
