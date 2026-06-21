import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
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
    const { rows } = body;

    if (!rows || rows.length === 0) {
      return NextResponse.json({ message: "No rows to launch" }, { status: 400 });
    }

    // 1. Create the LaunchJob
    const job = await prisma.launchJob.create({
      data: {
        teamId,
        mode: "sheet",
        status: "QUEUED",
        createdById: session.user.id,
        totalAdsRequested: rows.length,
        adsLaunched: 0,
        adsFailed: 0,
      },
    });

    // 2. Create the LaunchRows
    for (const r of rows) {
      await prisma.launchRow.create({
        data: {
          launchJobId: job.id,
          creativeAssetId: r.creativeId,
          campaignName: r.campaignName,
          adSetName: r.adSetName,
          adSetId: r.adSetId || "act_1010203040", // Passing target adAccountId in adSetId column
          primaryText: r.primaryText,
          headline: r.headline,
          cta: r.cta,
          destinationUrl: r.destinationUrl,
          targetingOverrides: {},
          oneAdPerAdset: false,
          status: "DRAFT",
        },
      });
    }

    // 3. Trigger asynchronous background runner execution (non-blocking)
    executeLaunchJob(job.id).catch((err) => {
      console.error(`Background sheet launch run error: ${err.message}`);
    });

    return NextResponse.json({ success: true, jobId: job.id }, { status: 200 });
  } catch (error) {
    console.error("Sheets launch execution error:", error);
    return NextResponse.json(
      { message: "An unexpected error occurred while launching sheets campaign" },
      { status: 500 }
    );
  }
}
