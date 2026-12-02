
import { currentUserId } from "@clickjournal/auth";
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

    let caption: string;
    let latitude: number;
    let longitude: number;
    let photoBlobName: string;
    let visibility: "PUBLIC" | "PRIVATE" = "PRIVATE";
    let photo: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();

      const captionValue = formData.get("caption");
      const latitudeValue = formData.get("latitude");
      const longitudeValue = formData.get("longitude");
      const photoValue = formData.get("photo");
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

      caption = captionValue.trim();
      latitude = Number(latitudeValue);
      longitude = Number(longitudeValue);

      if (!(photoValue instanceof File) || photoValue.size === 0) {
        return errorResponse("A photograph is required");
      }

      if (!ALLOWED_IMAGE_TYPES.includes(photoValue.type)) {
        return errorResponse("Only JPG, PNG and WebP images are allowed");
      }

      if (photoValue.size > MAX_ATTACHMENT_BYTES) {
        return errorResponse("Photo must not exceed 5 MB", 413);
      }

      if (
        visibilityValue !== null &&
        visibilityValue !== "PUBLIC" &&
        visibilityValue !== "PRIVATE"
      ) {
        return errorResponse("Invalid visibility");
      }

      visibility = visibilityValue === "PUBLIC" ? "PUBLIC" : "PRIVATE";
      photo = photoValue;
      photoBlobName = "";
    } else {
      // Preserve the existing JSON request format.
      const body = await request.json();

      if (
        typeof body.caption !== "string" ||
        typeof body.photoBlobName !== "string" ||
        typeof body.latitude !== "number" ||
        typeof body.longitude !== "number"
      ) {
        return errorResponse("Invalid post data");
      }

      if (
        body.visibility !== undefined &&
        body.visibility !== "PUBLIC" &&
        body.visibility !== "PRIVATE"
      ) {
        return errorResponse("Invalid visibility");
      }

      caption = body.caption.trim();
      latitude = body.latitude;
      longitude = body.longitude;
      photoBlobName = body.photoBlobName;
      visibility = body.visibility ?? "PRIVATE";
    }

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

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return errorResponse("User not found or inactive", 401, "UNAUTHORIZED");
    }

    const postId = randomUUID();

    if (photo) {
      photoBlobName = await uploadAttachment(
        postId,
        photo.name,
        photo.type,
        await photo.arrayBuffer()
      );
    }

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
    console.error("Create post failed:", error);

    return errorResponse(
      "Unable to create post",
      500,
      "INTERNAL_ERROR"
    );
  }
}