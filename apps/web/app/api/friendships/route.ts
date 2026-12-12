// Send a friend request. Spec: docs/specs/friends/friendship.md
//   POST /api/friendships  { receiverId }  → 201 { friendship }
// The requester is always currentUserId(), never the request body.
import {
  currentUserId,
  UnauthenticatedError,
} from "@clickjournal/auth";
import {
  sendFriendRequest,
  sendFriendRequestSchema,
  listMyFriendships,
} from "@clickjournal/domain";
import { log } from "@clickjournal/log";
import { error, failureResponse } from "./respond";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = sendFriendRequestSchema.safeParse(body);
  if (!parsed.success) {
    return error(400, "VALIDATION_ERROR", "receiverId must be a valid id");
  }

  try {
    const userId = await currentUserId();
    const result = await sendFriendRequest(userId, parsed.data.receiverId);
    if (!result.ok) return failureResponse(result);
    return Response.json({ friendship: result.friendship }, { status: 201 });
  } catch (err) {
    if (err instanceof UnauthenticatedError) {
      return error(401, "UNAUTHENTICATED", "Sign in to continue");
    }

    log.error({ err }, "send friend request failed");
    return error(500, "INTERNAL_ERROR", "Something went wrong");
  }
}

export async function GET() {
  try {
    const userId = await currentUserId();
    const friendships = await listMyFriendships(userId);

    return Response.json(friendships, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    if (err instanceof UnauthenticatedError) {
      return error(
        401,
        "UNAUTHENTICATED",
        "Sign in to continue"
      );
    }

    log.error({ err }, "list friendships failed");

    return error(
      500,
      "INTERNAL_ERROR",
      "Something went wrong"
    );
  }
}