import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { placementGroup } = await req.json();
    const { id: assetId } = await context.params;

    const updated = await prisma.creativeAsset.update({
      where: { id: assetId },
      data: { detectedPlacementGroup: placementGroup },
    });

    return NextResponse.json({ success: true, asset: updated });
  } catch (error) {
    console.error("Update placement error:", error);
    return NextResponse.json(
      { message: "Failed to update placement" },
      { status: 500 }
    );
  }
}
