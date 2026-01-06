import { env } from "@/lib/env";
import { db } from "@linkedin-agent/db";
import { encrypt } from "@linkedin-agent/encryption";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  if (!code || !state) {
    return NextResponse.redirect(
      `${env.NEXTAUTH_URL}/error?message=oauth_failed`
    );
  }

  let parsedState: { workspaceId: string; userId: string };
  try {
    parsedState = JSON.parse(state);
  } catch {
    return NextResponse.redirect(
      `${env.NEXTAUTH_URL}/error?message=invalid_state`
    );
  }

  const { workspaceId, userId } = parsedState;

  // Exchange code for access token
  const tokenResponse = await fetch(
    "https://www.linkedin.com/oauth/v2/accessToken",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: env.LINKEDIN_CLIENT_ID,
        client_secret: env.LINKEDIN_CLIENT_SECRET,
        redirect_uri: `${env.NEXTAUTH_URL}/api/integrations/linkedin/callback`,
      }),
    }
  );

  const tokens = await tokenResponse.json();

  if (!tokens.access_token) {
    return NextResponse.redirect(
      `${env.NEXTAUTH_URL}/error?message=token_exchange_failed`
    );
  }

  // Get LinkedIn member profile
  const profileResponse = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const profile = await profileResponse.json();

  // Store encrypted tokens
  await db.linkedInConnection.upsert({
    where: {
      workspaceId_memberUrn: {
        workspaceId,
        memberUrn: `urn:li:person:${profile.sub}`,
      },
    },
    update: {
      accessTokenEnc: encrypt(tokens.access_token),
      expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      scopes: tokens.scope?.split(" ") || [],
      metadata: { profile },
    },
    create: {
      workspaceId,
      memberUrn: `urn:li:person:${profile.sub}`,
      accessTokenEnc: encrypt(tokens.access_token),
      expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      scopes: tokens.scope?.split(" ") || [],
      metadata: { profile },
    },
  });

  // Log audit event
  await db.auditLog.create({
    data: {
      workspaceId,
      userId,
      action: "LINKEDIN_CONNECTED",
      details: { memberUrn: `urn:li:person:${profile.sub}` },
    },
  });

  return NextResponse.redirect(
    `${env.NEXTAUTH_URL}/workspace/${workspaceId}/integrations?success=true`
  );
}
