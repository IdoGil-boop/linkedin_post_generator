import { auth } from "@/lib/auth";
import { db } from "@linkedin-agent/db";
import { GenerateContentRequestSchema } from "@linkedin-agent/shared";
import { GeminiClient, GeminiContentGenerator } from "@linkedin-agent/gemini-sdk";
import { decrypt } from "@linkedin-agent/encryption";
import { env } from "@/lib/env";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  // Validate request
  const parseResult = GenerateContentRequestSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parseResult.error.issues },
      { status: 400 }
    );
  }

  const request = parseResult.data;

  try {
    // Get brand brief
    const brandBrief = await db.brandBrief.findUnique({
      where: { id: request.brandBriefId },
    });

    if (!brandBrief) {
      return NextResponse.json(
        { error: "Brand brief not found" },
        { status: 404 }
      );
    }

    // Verify workspace access
    const membership = await db.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: brandBrief.workspaceId,
          userId: session.user.id,
        },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get Gemini API key (workspace-specific or fallback to server key)
    let apiKey: string;

    const geminiConnection = await db.geminiConnection.findUnique({
      where: { workspaceId: brandBrief.workspaceId },
    });

    if (geminiConnection) {
      apiKey = decrypt(geminiConnection.apiKeyEnc);
    } else {
      apiKey = env.GEMINI_API_KEY;
    }

    // Initialize Gemini clients
    const client = new GeminiClient({ apiKey });
    const contentGen = new GeminiContentGenerator(client);

    // Generate posts
    const posts = await contentGen.generateLinkedInPosts({
      brandBrief: brandBrief.extractedJson as any,
      contentType: request.contentType,
      tone: request.tone,
      keywords: request.keywords,
      maxLength: request.maxLength,
      count: request.count,
    });

    return NextResponse.json({ posts });
  } catch (error) {
    console.error("Error generating content:", error);
    return NextResponse.json(
      {
        error: "Failed to generate content",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
