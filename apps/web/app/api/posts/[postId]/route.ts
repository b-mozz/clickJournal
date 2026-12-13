
// Owner-only memory deletion.
import {
  currentUserId,
  UnauthenticatedError,
} from "@clickjournal/auth";
import {
  deleteOwnPost,
  postParamsSchema,
} from "@clickjournal/domain";
import { log } from "@clickjournal/log";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ postId: string }>;
};

function error(
  status: number,
  code: string,
  message: string
) {
  return Response.json(
    { error: { code, message } },
    { status }
  );
}

export async function DELETE(
  _request: Request,
  context: RouteContext
) {
  try {
    const userId = await currentUserId();

    const parsed = postParamsSchema.safeParse(
      await context.params
    );

    if (!parsed.success) {
      return error(
        400,
        "VALIDATION_ERROR",
        "Invalid post ID"
      );
    }

    const deleted = await deleteOwnPost(
      userId,
      parsed.data.postId
    );

    if (!deleted) {
      return error(
        404,
        "NOT_FOUND",
        "Post not found"
      );
    }

    return Response.json({
      success: true,
    });
  } catch (err) {
    if (err instanceof UnauthenticatedError) {
      return error(
        401,
        "UNAUTHENTICATED",
        "Sign in to continue"
      );
    }

    log.error(
      { err, action: "deletePost" },
      "Post deletion failed"
    );

    return error(
      500,
      "INTERNAL_ERROR",
      "Unable to delete post"
    );
  }
}
