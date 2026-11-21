import { auth, currentUser } from "@clerk/nextjs/server";
import { connection } from "next/server";
import { mongoConfigured, users, type UserDoc } from "./db";

/**
 * Clerk owns sign-in, sign-up and sign-out. This module only resolves the Clerk session to
 * the MongoDB user record that owns plans and the free-generation counter.
 */

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  picture: string;
  plan: "free" | "pro";
  usedGenerations: number;
  createdAt: string;
};

function toSessionUser(user: UserDoc): SessionUser {
  return {
    id: user._id!.toString(),
    email: user.email,
    name: user.name,
    picture: user.picture,
    plan: user.plan,
    usedGenerations: user.usedGenerations,
    createdAt: user.createdAt.toISOString(),
  };
}

type ClerkProfile = {
  clerkId: string;
  email: string;
  name: string;
  picture: string;
};

async function clerkProfile(): Promise<ClerkProfile | null> {
  const profile = await currentUser();
  if (!profile) return null;

  const email = profile.primaryEmailAddress?.emailAddress?.toLowerCase();
  if (!email) return null;

  return {
    clerkId: profile.id,
    email,
    name:
      profile.fullName ||
      [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
      email.split("@")[0],
    picture: profile.imageUrl || "",
  };
}

/**
 * Create the MongoDB record for a first-time Clerk user. Accounts created before the
 * Clerk migration have no clerkId, so claim one by email first to keep its plans.
 */
async function provisionUser(profile: ClerkProfile): Promise<UserDoc | null> {
  const collection = await users();

  const legacy = await collection.findOne({
    email: profile.email,
    clerkId: { $exists: false },
  });

  if (legacy) {
    const linked = await collection.findOneAndUpdate(
      { _id: legacy._id, clerkId: { $exists: false } },
      {
        $set: {
          clerkId: profile.clerkId,
          email: profile.email,
          name: profile.name,
          picture: profile.picture,
        },
      },
      { returnDocument: "after" },
    );
    if (linked) return linked;
  }

  try {
    const created = await collection.findOneAndUpdate(
      { clerkId: profile.clerkId },
      {
        $set: {
          clerkId: profile.clerkId,
          email: profile.email,
          name: profile.name,
          picture: profile.picture,
        },
        $setOnInsert: {
          plan: "free",
          usedGenerations: 0,
          createdAt: new Date(),
        },
      },
      { upsert: true, returnDocument: "after" },
    );
    return created;
  } catch (error) {
    // A parallel first request may have inserted the same Clerk user.
    const existing = await collection.findOne({ clerkId: profile.clerkId });
    if (existing) return existing;
    console.error("[auth] could not provision user", error);
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  if (!mongoConfigured()) return null;

  // Auth reads request headers; opt the page into dynamic rendering before that read.
  // Kept outside the try so Next's DYNAMIC_SERVER_USAGE signal is not swallowed.
  await connection();

  try {
    const { userId } = await auth();
    if (!userId) return null;

    const collection = await users();
    const found = await collection.findOne({ clerkId: userId });
    if (found) {
      return toSessionUser(found);
    }

    const profile = await clerkProfile();
    if (!profile) return null;
    const created = await provisionUser(profile);
    return created ? toSessionUser(created) : null;
  } catch (error) {
    console.error("[auth] session lookup failed", error);
    return null;
  }
}
