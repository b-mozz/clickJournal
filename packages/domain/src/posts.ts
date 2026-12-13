// Post reads for the map and the photo route. Every function takes the current
// user's id. Specs: docs/specs/map/my-map.md, docs/specs/posts/post-photo.md

import { prisma } from "@clickjournal/db";
import { z } from "zod";
import {
  visiblePostWhere,
  acceptedFriendWhere,
} from "./visibility";

export const postParamsSchema = z.object({
  postId: z.string().trim().min(1).max(100),
});

// Rough NYC rectangle. Includes slivers of NJ and Nassau by design (see spec).
export const NYC_BOUNDS = {
  west: -74.26,
  south: 40.49,
  east: -73.7,
  north: 40.92,
} as const;

export const MAP_POST_LIMIT = 500;

export type MapPost = {
  id: string;
  caption: string | null;
  latitude: number;
  longitude: number;
  createdAt: Date;
};

// The current user's own posts inside NYC, newest first, at most MAP_POST_LIMIT.
export async function listMyMapPosts(userId: string): Promise<MapPost[]> {
  return prisma.post.findMany({
    where: {
      authorId: userId,
      deletedAt: null,
      latitude: { gte: NYC_BOUNDS.south, lte: NYC_BOUNDS.north },
      longitude: { gte: NYC_BOUNDS.west, lte: NYC_BOUNDS.east },
    },
    select: { id: true, caption: true, latitude: true, longitude: true, createdAt: true },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: MAP_POST_LIMIT,
  });
}

// The blob name of a post the user can see, or null (→ 404) when it is
// unknown, soft-deleted, or not visible. Never send the result to a client.
export async function getVisiblePhotoBlobName(
  userId: string,
  postId: string
): Promise<string | null> {
  const post = await prisma.post.findFirst({
    where: visiblePostWhere(userId, postId),
    select: { photoBlobName: true },
  });
  return post?.photoBlobName ?? null;
}

export type FriendMapPost = MapPost & {
  authorName: string;
  visibility: "PUBLIC" | "FRIENDS";
};

// Shared memories from accepted friends inside NYC.
export async function listFriendsMapPosts(
  userId: string
): Promise<FriendMapPost[]> {
  const posts = await prisma.post.findMany({
    where: {
      authorId: { not: userId },
      author: acceptedFriendWhere(userId),
      deletedAt: null,
      visibility: { in: ["PUBLIC", "FRIENDS"] },
      latitude: {
        gte: NYC_BOUNDS.south,
        lte: NYC_BOUNDS.north,
      },
      longitude: {
        gte: NYC_BOUNDS.west,
        lte: NYC_BOUNDS.east,
      },
    },
    select: {
      id: true,
      caption: true,
      latitude: true,
      longitude: true,
      createdAt: true,
      visibility: true,
      author: {
        select: {
          name: true,
          username: true,
        },
      },
    },
    orderBy: [
      { createdAt: "desc" },
      { id: "asc" },
    ],
    take: MAP_POST_LIMIT,
  });

  return posts.map((post) => ({
    id: post.id,
    caption: post.caption,
    latitude: post.latitude,
    longitude: post.longitude,
    createdAt: post.createdAt,
    authorName:
      post.author.name || post.author.username,
    visibility:
      post.visibility === "FRIENDS"
        ? "FRIENDS"
        : "PUBLIC",
  }));
}

// Soft-delete a memory only when the caller owns it.
export async function deleteOwnPost(
  userId: string,
  postId: string
): Promise<boolean> {
  const result = await prisma.post.updateMany({
    where: {
      id: postId,
      authorId: userId,
      author: { isActive: true },
      deletedAt: null,
    },
    data: {
      deletedAt: new Date(),
    },
  });

  return result.count === 1;
}
