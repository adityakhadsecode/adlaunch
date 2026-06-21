import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { classifyAspectRatio } from "@/lib/creative/placement-mapper";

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
    const { files } = body;

    const assets = [];

    for (const f of files) {
      const { aspectRatio, placementGroup } = classifyAspectRatio(f.w, f.h);

      // Create mock creative record
      const asset = await prisma.creativeAsset.create({
        data: {
          teamId,
          sourceType: "drive",
          driveFileId: `mock_drive_file_${Math.random().toString(36).substring(7)}`,
          s3Key: f.name,
          fileUrl: f.type === "video" 
            ? "https://www.w3schools.com/html/mov_bbb.mp4" // sample mp4
            : `https://picsum.photos/seed/${f.name.split(".")[0]}/1080/1080`, // sample image
          fileType: f.type,
          dimensions: `${f.w}x${f.h}`,
          aspectRatio,
          detectedPlacementGroup: placementGroup,
          uploadStatus: "ready",
        },
      });
      assets.push(asset);
    }

    return NextResponse.json({ success: true, assets }, { status: 200 });
  } catch (error) {
    console.error("Mock drive sync error:", error);
    return NextResponse.json(
      { message: "An unexpected error occurred during drive synchronization simulation" },
      { status: 500 }
    );
  }
}
