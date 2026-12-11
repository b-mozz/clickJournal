
// The signed-in user's NYC map. Spec: docs/specs/map/my-map.md
import {
  currentUserId,
  UnauthenticatedError,
  signOut,
} from "@clickjournal/auth";
import { listMyMapPosts, NYC_BOUNDS } from "@clickjournal/domain";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MyMap, type MapPin } from "../../components/MyMap";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My map · ClickJournal",
};

export default async function MapPage() {
  let userId: string;

  try {
    userId = await currentUserId();
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      redirect("/login?callbackUrl=/map");
    }

    throw error;
  }

  const posts = await listMyMapPosts(userId);

  const pins: MapPin[] = posts.map((p) => ({
    id: p.id,
    caption: p.caption,
    latitude: p.latitude,
    longitude: p.longitude,
    createdAt: p.createdAt.toISOString(),
  }));

   return (
    <main className="relative h-svh w-full overflow-hidden">
      <MyMap pins={pins} bounds={NYC_BOUNDS} />

      <form
        className="absolute top-20 left-4 z-20"
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/" });
        }}
      >
        <button
          type="submit"
          className="glass rounded-full px-4 py-2 text-sm text-white"
        >
          Sign out
        </button>
      </form>
    </main>
  );
}