import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { db } from "@linkedin-agent/db";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { workspaceId } = await req.json();

  // Verify user has access to workspace
  const membership = await db.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: session.user.id,
      },
    },
  });

  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Build LinkedIn OAuth URL
  const params = new URLSearchParams({
    response_type: "code",
    client_id: env.LINKEDIN_CLIENT_ID,
    redirect_uri: `${env.NEXTAUTH_URL}/api/integrations/linkedin/callback`,
    scope:
      "r_basicprofile r_organization_social w_organization_social w_member_social rw_ads r_ads_reporting",
    state: JSON.stringify({ workspaceId, userId: session.user.id }),
  });

  return NextResponse.json({
    authUrl: `https://www.linkedin.com/oauth/v2/authorization?${params}`,
  });
}
