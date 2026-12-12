
import {
  currentUserId,
  UnauthenticatedError,
} from "@clickjournal/auth";
import { searchFriendUsers } from "@clickjournal/domain";
import { log } from "@clickjournal/log";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const userId = await currentUserId();

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() ?? "";

    if (query.length < 2 || query.length > 80) {
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Search must contain 2 to 80 characters",
          },
        },
        { status: 400 }
      );
    }

    const users = await searchFriendUsers(userId, query);

    return Response.json(
      { users },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (err) {
    if (err instanceof UnauthenticatedError) {
      return Response.json(
        {
          error: {
            code: "UNAUTHENTICATED",
            message: "Sign in to continue",
          },
        },
        { status: 401 }
      );
    }

    log.error({ err }, "friend user search failed");

    return Response.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Unable to search for users",
        },
      },
      { status: 500 }
    );
  }
}
