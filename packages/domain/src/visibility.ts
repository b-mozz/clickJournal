
// Accepted friendships in either direction.
export function acceptedFriendWhere(userId: string) {
  return {
    isActive: true,
    OR: [
      {
        friendshipsSent: {
          some: {
            receiverId: userId,
            status: "ACCEPTED" as const,
          },
        },
      },
      {
        friendshipsReceived: {
          some: {
            requesterId: userId,
            status: "ACCEPTED" as const,
          },
        },
      },
    ],
  };
}

// Shared authorization rule for posts, photographs and likes.
export function visibleToUser(userId: string) {
  return {
    deletedAt: null,
    author: { isActive: true },
    OR: [
      { authorId: userId },
      { visibility: "PUBLIC" as const },
      {
        visibility: "FRIENDS" as const,
        author: acceptedFriendWhere(userId),
      },
    ],
  };
}

export function visiblePostWhere(
  userId: string,
  postId: string
) {
  return {
    id: postId,
    ...visibleToUser(userId),
  };
}
