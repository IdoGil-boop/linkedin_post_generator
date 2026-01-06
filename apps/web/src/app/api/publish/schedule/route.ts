import { auth } from "@/lib/auth";
import { db } from "@linkedin-agent/db";
import { SchedulePostRequestSchema } from "@linkedin-agent/shared";
import { schedulePublishPost } from "@/lib/queue";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  // Validate request
  const parseResult = SchedulePostRequestSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parseResult.error.issues },
      { status: 400 }
    );
  }

  const request = parseResult.data;
  const workspaceId = body.workspaceId;

  try {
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

    // Create post draft
    const draft = await db.postDraft.create({
      data: {
        workspaceId,
        authorUrn: request.authorUrn,
        text: request.draft.text,
        landingUrl: request.draft.landingUrl,
        hashtagsJson: request.draft.hashtags || [],
        status: "SCHEDULED",
        scheduledFor: new Date(request.scheduledFor),
        metadata: {
          imageUrls: request.draft.imageUrls,
        },
      },
    });

    // Queue publish job
    await schedulePublishPost(
      {
        workspaceId,
        draftId: draft.id,
        userId: session.user.id,
      },
      new Date(request.scheduledFor)
    );

    // Create publish job record
    await db.publishJob.create({
      data: {
        workspaceId,
        type: "ORGANIC_POST",
        runAt: new Date(request.scheduledFor),
        payloadJson: {
          draftId: draft.id,
          authorUrn: request.authorUrn,
        },
        status: "PENDING",
      },
    });

    // Log audit event
    await db.auditLog.create({
      data: {
        workspaceId,
        userId: session.user.id,
        action: "POST_SCHEDULED",
        details: {
          draftId: draft.id,
          scheduledFor: request.scheduledFor,
        },
      },
    });

    return NextResponse.json({ draft });
  } catch (error) {
    console.error("Error scheduling post:", error);
    return NextResponse.json(
      {
        error: "Failed to schedule post",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
