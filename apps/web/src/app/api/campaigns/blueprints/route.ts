import { auth } from "@/lib/auth";
import { db } from "@linkedin-agent/db";
import { CampaignBlueprintRequestSchema } from "@linkedin-agent/shared";
import { LinkedInClient, LinkedInAdsClient } from "@linkedin-agent/linkedin-sdk";
import { decrypt } from "@linkedin-agent/encryption";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  // Validate request schema
  const parseResult = CampaignBlueprintRequestSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parseResult.error.issues },
      { status: 400 }
    );
  }

  const request = parseResult.data;
  const workspaceId = body.workspaceId;

  // Verify workspace access
  const membership = await db.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: session.user.id,
      },
    },
  });

  if (!membership || membership.role === "VIEWER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Get LinkedIn connection
  const connection = await db.linkedInConnection.findFirst({
    where: { workspaceId },
  });

  if (!connection) {
    return NextResponse.json(
      { error: "LinkedIn not connected" },
      { status: 400 }
    );
  }

  try {
    // Decrypt access token
    const accessToken = decrypt(connection.accessTokenEnc);

    // Initialize LinkedIn clients
    const linkedInClient = new LinkedInClient({ accessToken });
    const adsClient = new LinkedInAdsClient(linkedInClient);

    // Build targeting criteria
    const targetingCriteria = {
      include: {
        and: request.targeting.map((facet) => ({
          or: { [facet.type]: facet.values },
        })),
      },
    };

    // Validate targeting
    const validation = await adsClient.validateTargeting(targetingCriteria);

    if (!validation.valid) {
      return NextResponse.json(
        {
          error: "Invalid targeting",
          details: validation.errors,
        },
        { status: 400 }
      );
    }

    // Get bid guidance
    const bidGuidance = await adsClient.getBidGuidance({
      account: request.adAccountUrn,
      campaignType: request.objective,
      targetingCriteria,
    });

    // Create blueprint
    const blueprint = await db.campaignBlueprint.create({
      data: {
        workspaceId,
        objective: request.objective,
        targetingJson: request.targeting,
        budgetJson: request.budget,
        blueprintJson: {
          ...request,
          bidGuidance,
          validation,
          createdBy: session.user.id,
        },
        status: "REVIEW",
      },
    });

    // Log audit event
    await db.auditLog.create({
      data: {
        workspaceId,
        userId: session.user.id,
        action: "CAMPAIGN_CREATED",
        details: { blueprintId: blueprint.id },
      },
    });

    return NextResponse.json({ blueprint });
  } catch (error) {
    console.error("Error creating campaign blueprint:", error);
    return NextResponse.json(
      {
        error: "Failed to create campaign blueprint",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
