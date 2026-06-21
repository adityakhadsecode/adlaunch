import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { classifyAspectRatio } from "@/lib/creative/placement-mapper";
import { promises as fs } from "fs";
import path from "path";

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
    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ message: "No files uploaded" }, { status: 400 });
    }

    // Ensure upload directory exists
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    const assets = [];

    for (const file of files) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      // Create a unique filename
      const fileExt = path.extname(file.name);
      const fileBase = path.basename(file.name, fileExt).replace(/[^a-zA-Z0-9]/g, "_");
      const fileName = `${Date.now()}_${fileBase}${fileExt}`;
      const filePath = path.join(uploadDir, fileName);

      // Save to disk
      await fs.writeFile(filePath, buffer);

      // Save file url path
      const fileUrl = `/uploads/${fileName}`;

      // Set default sizes (simulating dimensions extraction)
      // In production, we'd use sharp (for images) or ffprobe (for videos)
      const width = file.type.startsWith("image") ? 1080 : 1920;
      const height = file.type.startsWith("image") ? 1080 : 1080;
      
      const { aspectRatio, placementGroup } = classifyAspectRatio(width, height);

      const asset = await prisma.creativeAsset.create({
        data: {
          teamId,
          sourceType: "upload",
          s3Key: fileName,
          fileUrl,
          fileType: file.type.startsWith("video") ? "video" : "image",
          dimensions: `${width}x${height}`,
          aspectRatio,
          detectedPlacementGroup: placementGroup,
          uploadStatus: "ready",
        },
      });

      assets.push(asset);
    }

    return NextResponse.json({ success: true, assets }, { status: 200 });
  } catch (error) {
    console.error("Creative upload error:", error);
    return NextResponse.json(
      { message: "An unexpected error occurred during creative upload" },
      { status: 500 }
    );
  }
}
