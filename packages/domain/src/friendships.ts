// Friend requests: validation + queries. The acting user's id is always passed
// in by the caller (from currentUserId()), never read from the request body.
// Spec: docs/specs/friends/friendship.md

import { prisma, type Friendship } from "@clickjournal/db";
import { z } from "zod";

export const sendFriendRequestSchema = z.object({
  receiverId: z.string().uuid(),
});

export const friendshipParamsSchema = z.object({
  id: z.string().uuid(),
});

export const respondFriendRequestSchema = z.object({
  status: z.enum(["ACCEPTED", "DECLINED"]),
});

export type FriendshipResult =
  | { ok: true; friendship: Friendship }
  | { ok: false; code: "VALIDATION_ERROR" | "NOT_FOUND" | "CONFLICT"; message: string };

// Creates a PENDING request from requesterId to receiverId. Any existing row
// between the two users, in either direction and in any status, is a conflict.
export async function sendFriendRequest(
  requesterId: string,
  receiverId: string
): Promise<FriendshipResult> {
  if (requesterId === receiverId) {
    return { ok: false, code: "VALIDATION_ERROR", message: "You can't friend yourself" };
  }

  const receiver = await prisma.user.findFirst({
    where: { id: receiverId, isActive: true },
    select: { id: true },
  });
  if (!receiver) return { ok: false, code: "NOT_FOUND", message: "User not found" };

  const existing = await prisma.friendship.findFirst({
    where: {
      OR: [
        { requesterId, receiverId },
        { requesterId: receiverId, receiverId: requesterId },
      ],
    },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, code: "CONFLICT", message: "A friend request already exists" };
  }

  try {
    const friendship = await prisma.friendship.create({ data: { requesterId, receiverId } });
    return { ok: true, friendship };
  } catch (err) {
    // Two identical requests raced past the check above; the unique index caught it.
    if ((err as { code?: string }).code === "P2002") {
      return { ok: false, code: "CONFLICT", message: "A friend request already exists" };
    }
    throw err;
  }
}

// Moves a PENDING request to ACCEPTED or DECLINED. Only the receiver may do
// this; to anyone else the request does not exist.
export async function respondToFriendRequest(
  userId: string,
  friendshipId: string,
  status: "ACCEPTED" | "DECLINED"
): Promise<FriendshipResult> {
  // The status guard in the WHERE makes the transition atomic: two concurrent
  // responses can't both succeed.
  const { count } = await prisma.friendship.updateMany({
    where: { id: friendshipId, receiverId: userId, status: "PENDING" },
    data: { status, respondedAt: new Date() },
  });

  const friendship = await prisma.friendship.findFirst({
    where: { id: friendshipId, receiverId: userId },
  });
  if (!friendship) return { ok: false, code: "NOT_FOUND", message: "Friend request not found" };
  if (count === 0) {
    return { ok: false, code: "CONFLICT", message: "This request was already answered" };
  }
  return { ok: true, friendship };
}
// Public profile fields used by the Friends interface.
// Never return emails, password hashes or OAuth credentials.
const friendProfileSelect = {
  id: true,
  username: true,
  name: true,
} as const;

// Find active users by their display name or username.
export async function searchFriendUsers(
  userId: string,
  search: string
) {
  const query = search.trim();

  if (query.length < 2 || query.length > 80) {
    return [];
  }

  return prisma.user.findMany({
  where: {
    id: { not: userId },
    isActive: true,
    friendshipsSent: {
      none: {
        receiverId: userId,
        status: { in: ["DECLINED", "BLOCKED"] },
      },
    },
    friendshipsReceived: {
      none: {
        requesterId: userId,
        status: { in: ["DECLINED", "BLOCKED"] },
      },
    },
    OR: [
        {
          username: {
            contains: query,
            mode: "insensitive",
          },
        },
        {
          name: {
            contains: query,
            mode: "insensitive",
          },
        },
      ],
    },
    select: friendProfileSelect,
    orderBy: { username: "asc" },
    take: 20,
  });
}

// Return friendships involving the signed-in user only.
export async function listMyFriendships(userId: string) {
  const relationships = await prisma.friendship.findMany({
    where: {
      OR: [
        { requesterId: userId },
        { receiverId: userId },
      ],
      status: {
        in: ["PENDING", "ACCEPTED"],
      },
      requester: { isActive: true },
      receiver: { isActive: true },
    },
    select: {
      id: true,
      requesterId: true,
      receiverId: true,
      status: true,
      requester: {
        select: friendProfileSelect,
      },
      receiver: {
        select: friendProfileSelect,
      },
    },
    orderBy: { id: "asc" },
  });

  const incoming = relationships
    .filter(
      (item) =>
        item.status === "PENDING" &&
        item.receiverId === userId
    )
    .map((item) => ({
      id: item.id,
      user: item.requester,
    }));

  const outgoing = relationships
    .filter(
      (item) =>
        item.status === "PENDING" &&
        item.requesterId === userId
    )
    .map((item) => ({
      id: item.id,
      user: item.receiver,
    }));

  const friends = relationships
    .filter((item) => item.status === "ACCEPTED")
    .map((item) => ({
      id: item.id,
      user:
        item.requesterId === userId
          ? item.receiver
          : item.requester,
    }));

  return { incoming, outgoing, friends };
}