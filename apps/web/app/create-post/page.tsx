
import Link from "next/link";
import CreatePostForm from "../create-post-form";

export default function CreatePostPage() {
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