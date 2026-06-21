import { prisma } from "@/lib/db";
import { MetaApiClient } from "@/lib/meta";
import { resolveNamingPattern } from "@/lib/meta/naming-engine";

export async function executeLaunchJob(jobId: string) {
  try {
    // 1. Load job details
    const job = await prisma.launchJob.findUnique({
      where: { id: jobId },
      include: { team: { include: { metaConnection: true } }, rows: true },
    });

    if (!job) return;

    // Update status to LAUNCHING
    await prisma.launchJob.update({
      where: { id: jobId },
      data: { status: "LAUNCHING" },
    });

    const accessToken = job.team.metaConnection?.accessToken || "mock";
    const rows = job.rows;

    let campaignId = "";
    let adsLaunched = 0;
    let adsFailed = 0;

    // We assume the first row holds the target campaign details
    const firstRow = rows[0];
    if (!firstRow) {
      await prisma.launchJob.update({
        where: { id: jobId },
        data: { status: "FAILED", errorLog: "No launch rows found." },
      });
      return;
    }

    // Get Meta API Client
    const metaClient = new MetaApiClient(accessToken, firstRow.adSetId || "act_1010203040");

    // 2. Resolve Campaign Name and Create
    try {
      const campaignName = firstRow.campaignName || "AdLaunch Bulk Campaign";
      campaignId = await metaClient.createCampaign({
        name: campaignName,
        objective: "OUTCOME_SALES", // Sales conversions
      });
    } catch (err: any) {
      // If campaign creation fails, fail all rows
      await prisma.$transaction([
        prisma.launchJob.update({
          where: { id: jobId },
          data: { status: "FAILED", errorLog: `Campaign creation failed: ${err.message}` },
        }),
        prisma.launchRow.updateMany({
          where: { launchJobId: jobId },
          data: { status: "FAILED", metaError: `Campaign creation failed: ${err.message}` },
        }),
      ]);
      return;
    }

    // 3. Loop over rows and create AdSets & Ads
    for (const row of rows) {
      try {
        await prisma.launchRow.update({
          where: { id: row.id },
          data: { status: "PENDING" },
        });

        // Get creative asset details
        const creative = row.creativeAssetId
          ? await prisma.creativeAsset.findUnique({ where: { id: row.creativeAssetId } })
          : null;

        const creativeName = creative ? creative.s3Key.split(".")[0] : "creative_asset";

        // Create AdSet
        const adSetName = row.adSetName || `${creativeName}_AdSet`;
        const adSetId = await metaClient.createAdSet({
          campaignId,
          name: adSetName,
          budgetType: "DAILY",
          budgetAmount: 50.0,
          targeting: {
            geo_locations: { countries: ["US"] },
            age_min: 18,
            age_max: 65,
          },
          placements: ["facebook_feed", "instagram_feed"],
        });

        // Mock uploading image and getting hash
        const imageHash = creative?.metaHash || "mock_image_hash_123456";

        // Create AdCreative
        const creativeId = await metaClient.createAdCreative({
          name: `${creativeName}_Creative`,
          imageHash,
          primaryText: row.primaryText,
          headline: row.headline,
          description: row.description || undefined,
          cta: row.cta,
          destinationUrl: row.destinationUrl,
          pageId: "mock_page_id",
        });

        // Create Ad
        const adName = `${creativeName}_Ad`;
        const adId = await metaClient.createAd({
          adSetId,
          creativeId,
          name: adName,
        });

        // Update row to SUCCESS
        await prisma.launchRow.update({
          where: { id: row.id },
          data: {
            status: "SUCCESS",
            metaAdId: adId,
            campaignId,
            adSetId,
          },
        });

        // Increment successfully launched counter
        adsLaunched++;

        // Increment subscription counter
        await prisma.subscription.update({
          where: { teamId: job.teamId },
          data: { usageCounter: { increment: 1 } },
        });

        // Add audit log
        await prisma.auditLog.create({
          data: {
            teamId: job.teamId,
            action: "CREATE_AD",
            details: JSON.stringify({ adId, adName, adSetId, campaignId }),
          },
        });

      } catch (rowErr: any) {
        adsFailed++;
        await prisma.launchRow.update({
          where: { id: row.id },
          data: {
            status: "FAILED",
            metaError: rowErr.message || "Failed to create ad components",
          },
        });
      }
    }

    // 4. Set job final status
    const finalStatus = adsFailed === rows.length ? "FAILED" : "COMPLETED";
    await prisma.launchJob.update({
      where: { id: jobId },
      data: {
        status: finalStatus,
        adsLaunched,
        adsFailed,
        errorLog: adsFailed > 0 ? `Some ads failed to launch (${adsFailed} failed).` : null,
      },
    });

  } catch (error: any) {
    console.error(`Background job ${jobId} crashed:`, error);
    await prisma.launchJob.update({
      where: { id: jobId },
      data: { status: "FAILED", errorLog: `Job worker crashed: ${error.message}` },
    });
  }
}
