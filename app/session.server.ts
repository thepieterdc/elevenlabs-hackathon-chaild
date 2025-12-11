import { createCookieSessionStorage } from "@remix-run/node";
import type { ChildProfile } from "~/types";

const sessionSecret = process.env.SESSION_SECRET || "default-secret-change-in-production";

const { getSession, commitSession, destroySession } =
  createCookieSessionStorage({
    cookie: {
      name: "__chaild_session",
      httpOnly: true,
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
      sameSite: "lax",
      secrets: [sessionSecret],
      secure: process.env.NODE_ENV === "production",
    },
  });

export { getSession, commitSession, destroySession };

export async function getChildProfile(request: Request): Promise<ChildProfile | null> {
  const session = await getSession(request.headers.get("Cookie"));
  const profile = session.get("childProfile");
  return profile || null;
}

export async function setChildProfile(request: Request, profile: ChildProfile) {
  const session = await getSession(request.headers.get("Cookie"));
  session.set("childProfile", profile);
  return commitSession(session);
}
