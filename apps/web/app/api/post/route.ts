import { NYC_BOUNDS } from "@clickjournal/domain";
import {
  currentUserId,
  UnauthenticatedError,
} from "@clickjournal/auth";
import { prisma } from "@clickjournal/db";
import {
  uploadAttachment,
  MAX_ATTACHMENT_BYTES,
} from "@clickjournal/services";
import { randomUUID } from "node:crypto";


const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function errorResponse(
  message: string,
  status = 400,
  code = "INVALID_INPUT"
) {
  return Response.json(
    { error: { code, message } },
    { status }
  );
}

export async function POST(request: Request) {
  try {
    const userId = await currentUserId();
    const contentType = request.headers.get("content-type") ?? "";

    // Only accept multipart form submissions.
    if (!contentType.toLowerCase().startsWith("multipart/form-data;")) {
      return errorResponse(
        "Only multipart form data is accepted",
        415,
        "UNSUPPORTED_MEDIA_TYPE"
      );
    }

    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return errorResponse("Invalid multipart form data");
    }

    // Clients must never choose an existing blob name.
    if (formData.has("photoBlobName")) {
      return errorResponse("Client-supplied blob names are not allowed");
    }

    const captionValue = formData.get("caption");
    const latitudeValue = formData.get("latitude");
    const longitudeValue = formData.get("longitude");
    const photo = formData.get("photo");
    const visibilityValue = formData.get("visibility");

    if (
      typeof captionValue !== "string" ||
      typeof latitudeValue !== "string" ||
      typeof longitudeValue !== "string" ||
      !latitudeValue.trim() ||
      !longitudeValue.trim()
    ) {
      return errorResponse("Invalid post data");
    }

    const caption = captionValue.trim();
    const latitude = Number(latitudeValue);
    const longitude = Number(longitudeValue);

    if (!(photo instanceof File) || photo.size === 0) {
      return errorResponse("A photograph is required");
    }

    if (!ALLOWED_IMAGE_TYPES.includes(photo.type)) {
      return errorResponse("Only JPG, PNG and WebP images are allowed");
    }

    if (photo.size > MAX_ATTACHMENT_BYTES) {
      return errorResponse("Photo must not exceed 5 MB", 413);
    }

    if (
      visibilityValue !== null &&
      visibilityValue !== "PUBLIC" &&
      visibilityValue !== "PRIVATE" &&
      visibilityValue !== "FRIENDS"
    ) {
      return errorResponse("Invalid visibility");
    }

    const visibility =
      visibilityValue === "PUBLIC"
        ? "PUBLIC"
        : visibilityValue === "FRIENDS"
          ? "FRIENDS"
          : "PRIVATE";

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return errorResponse("Invalid coordinates");
    }
    if (
      latitude < NYC_BOUNDS.south ||
      latitude > NYC_BOUNDS.north ||
      longitude < NYC_BOUNDS.west ||
      longitude > NYC_BOUNDS.east
    ) {
      return errorResponse(
        "Please select a location within the supported NYC map area.",
        400,
        "LOCATION_OUTSIDE_SUPPORTED_AREA"
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return errorResponse(
        "User not found or inactive",
        401,
        "UNAUTHORIZED"
      );
    }

    // The server generates the post ID and blob name.
    const postId = randomUUID();

    const photoBlobName = await uploadAttachment(
      postId,
      photo.name,
      photo.type,
      await photo.arrayBuffer()
    );

    const post = await prisma.post.create({
      data: {
        id: postId,
        authorId: userId,
        caption,
        photoBlobName,
        latitude,
        longitude,
        visibility,
      },
      select: {
        id: true,
        authorId: true,
        caption: true,
        latitude: true,
        longitude: true,
        visibility: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return Response.json({ post }, { status: 201 });
    } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return errorResponse(
        "Sign in to continue",
        401,
        "UNAUTHENTICATED"
      );
    }

    console.error("Create post failed:", error);

    return errorResponse(
      "Unable to create post",
      500,
      "INTERNAL_ERROR"
    );
  }
}