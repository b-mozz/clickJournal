
import { describe, it, expect, beforeAll, beforeEach } from "vitest";

type PrismaClient = import("@clickjournal/db").PrismaClient;
type Domain = typeof import("@clickjournal/domain");

let prisma: PrismaClient;
let domain: Domain;

const alice = "shared-alice";
const bob = "shared-bob";
const charlie = "shared-charlie";

const CENTRAL_PARK = {
  latitude: 40.7829,
  longitude: -73.9654,
};

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;

  prisma = (await import("@clickjournal/db")).prisma;
  domain = await import("@clickjournal/domain");

  for (const id of [alice, bob, charlie]) {
    await prisma.user.upsert({
      where: { id },
      create: {
        id,
        username: id,
        email: `${id}@test.local`,
        passwordHash: "!test-user-has-no-password!",
      },
      update: {},
    });
  }
}, 30000);

beforeEach(async () => {
  await prisma.like.deleteMany();
  await prisma.post.deleteMany();
  await prisma.friendship.deleteMany();
});

async function makeFriends(
  requesterId = alice,
  receiverId = bob,
  status: "ACCEPTED" | "PENDING" | "DECLINED" | "BLOCKED" = "ACCEPTED"
) {
  return prisma.friendship.create({
    data: {
      requesterId,
      receiverId,
      status,
    },
  });
}

async function makePost(
  authorId: string,
  visibility: "PRIVATE" | "FRIENDS" | "CLOSE_FRIENDS" | "PUBLIC",
  deletedAt: Date | null = null
) {
  return prisma.post.create({
    data: {
      authorId,
      visibility,
      deletedAt,
      caption: "Exploring Central Park",
      photoBlobName: "test/photo.jpg",
      ...CENTRAL_PARK,
    },
  });
}

describe("Friends' shared memories", () => {
  it("shows public posts from accepted friends", async () => {
    await makeFriends();
    const post = await makePost(bob, "PUBLIC");

    const posts = await domain.listFriendsMapPosts(alice);

    expect(posts.map((p) => p.id)).toEqual([post.id]);
  });

  it("shows friends-only posts from accepted friends", async () => {
    await makeFriends();
    const post = await makePost(bob, "FRIENDS");

    const posts = await domain.listFriendsMapPosts(alice);

    expect(posts.map((p) => p.id)).toEqual([post.id]);
  });

  it("supports friendships in either direction", async () => {
    await makeFriends(bob, alice);
    const post = await makePost(bob, "FRIENDS");

    const posts = await domain.listFriendsMapPosts(alice);

    expect(posts.map((p) => p.id)).toEqual([post.id]);
  });

  it("does not expose private or close-friends posts", async () => {
    await makeFriends();
    await makePost(bob, "PRIVATE");
    await makePost(bob, "CLOSE_FRIENDS");

    expect(await domain.listFriendsMapPosts(alice)).toEqual([]);
  });

  it("excludes public posts from strangers", async () => {
    await makePost(charlie, "PUBLIC");

    expect(await domain.listFriendsMapPosts(alice)).toEqual([]);
  });

  it.each(["PENDING", "DECLINED", "BLOCKED"] as const)(
    "excludes posts from %s friendships",
    async (status) => {
      await makeFriends(alice, bob, status);
      await makePost(bob, "PUBLIC");
      await makePost(bob, "FRIENDS");

      expect(await domain.listFriendsMapPosts(alice)).toEqual([]);
    }
  );

  it("excludes deleted memories", async () => {
    await makeFriends();
    await makePost(bob, "PUBLIC", new Date());

    expect(await domain.listFriendsMapPosts(alice)).toEqual([]);
  });

  it("keeps My Places separate from friends' memories", async () => {
    await makeFriends();

    const mine = await makePost(alice, "PRIVATE");
    const theirs = await makePost(bob, "PUBLIC");

    expect(
      (await domain.listMyMapPosts(alice)).map((p) => p.id)
    ).toEqual([mine.id]);

    expect(
      (await domain.listFriendsMapPosts(alice)).map((p) => p.id)
    ).toEqual([theirs.id]);
  });
});

describe("Shared photograph and like authorization", () => {
  it("allows accepted friends to retrieve friends-only photos", async () => {
    await makeFriends();
    const post = await makePost(bob, "FRIENDS");

    expect(
      await domain.getVisiblePhotoBlobName(alice, post.id)
    ).toBe("test/photo.jpg");
  });

  it("denies strangers access to friends-only photos", async () => {
    await makeFriends();
    const post = await makePost(bob, "FRIENDS");

    expect(
      await domain.getVisiblePhotoBlobName(charlie, post.id)
    ).toBeNull();
  });

  it("denies friends access to private photos", async () => {
    await makeFriends();
    const post = await makePost(bob, "PRIVATE");

    expect(
      await domain.getVisiblePhotoBlobName(alice, post.id)
    ).toBeNull();
  });

  it("allows friends to like friends-only posts", async () => {
    await makeFriends();
    const post = await makePost(bob, "FRIENDS");

    expect(await domain.likePost(alice, post.id)).toEqual({
      liked: true,
      count: 1,
    });
  });

  it("prevents strangers from liking friends-only posts", async () => {
    const post = await makePost(bob, "FRIENDS");

    expect(
      await domain.likePost(charlie, post.id)
    ).toBeNull();
  });
});

describe("Owner-only memory deletion", () => {
  it("allows an owner to delete their own memory", async () => {
    const post = await makePost(alice, "PUBLIC");

    expect(
      await domain.deleteOwnPost(alice, post.id)
    ).toBe(true);

    const deleted = await prisma.post.findUnique({
      where: { id: post.id },
    });

    expect(deleted?.deletedAt).not.toBeNull();
    expect(await domain.listMyMapPosts(alice)).toEqual([]);
  });

  it("prevents friends from deleting another user's memory", async () => {
    await makeFriends();
    const post = await makePost(bob, "PUBLIC");

    expect(
      await domain.deleteOwnPost(alice, post.id)
    ).toBe(false);

    const original = await prisma.post.findUnique({
      where: { id: post.id },
    });

    expect(original?.deletedAt).toBeNull();
  });

  it("hides deleted posts from friends' maps", async () => {
    await makeFriends();
    const post = await makePost(bob, "PUBLIC");

    await domain.deleteOwnPost(bob, post.id);

    expect(await domain.listFriendsMapPosts(alice)).toEqual([]);
  });

  it("prevents access to deleted photographs", async () => {
    const post = await makePost(alice, "PUBLIC");

    await domain.deleteOwnPost(alice, post.id);

    expect(
      await domain.getVisiblePhotoBlobName(alice, post.id)
    ).toBeNull();

    expect(
      await domain.getVisiblePhotoBlobName(bob, post.id)
    ).toBeNull();
  });

  it("prevents likes on deleted memories", async () => {
    const post = await makePost(alice, "PUBLIC");

    await domain.deleteOwnPost(alice, post.id);

    expect(await domain.likePost(bob, post.id)).toBeNull();
    expect(await domain.getLikeState(alice, post.id)).toBeNull();
  });

  it("does not delete the same memory twice", async () => {
    const post = await makePost(alice, "PRIVATE");

    expect(await domain.deleteOwnPost(alice, post.id)).toBe(true);
    expect(await domain.deleteOwnPost(alice, post.id)).toBe(false);
  });
});
