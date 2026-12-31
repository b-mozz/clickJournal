
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  currentUserId,
  UnauthenticatedError,
} from "@clickjournal/auth";
import CreatePostForm from "../create-post-form";

export const dynamic = "force-dynamic";

export default async function CreatePostPage() {
  try {
    await currentUserId();
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      redirect("/login?callbackUrl=/create-post");
    }

    throw error;
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <Link href="/map" className="text-sm underline">
        ← Back to map
      </Link>

      <h1 className="mt-6 mb-2 text-3xl font-bold">
        Create a Post
      </h1>

      <p className="mb-6 text-gray-500">
        Photograph your city, one place at a time.
      </p>

      <CreatePostForm />
    </main>
  );
}
