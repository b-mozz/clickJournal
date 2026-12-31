import { NextResponse } from "next/server";
import { prisma } from "@clickjournal/db";

export async function POST() {
  return NextResponse.json(
    {
      error: "Please sign up using GitHub",
    },
    {
      status: 405,
      headers: { Allow: "GET" },
    }
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");

  if (!username) {
    return NextResponse.json(
      { error: "Username is required" },
      { status: 400 }
    );
  }

  const user = await prisma.user.findFirst({
    where: {
      username,
      isActive: true,
    },
    select: {
      username: true,
      isPublic: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!user) {
    return NextResponse.json(
      { error: "User not found" },
      { status: 404 }
    );
  }

  return NextResponse.json(user);
}