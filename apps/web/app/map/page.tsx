
// The signed-in user's NYC map. Spec: docs/specs/map/my-map.md
import {
  currentUserId,
  UnauthenticatedError,
  signOut,
} from "@clickjournal/auth";
import {
  listMyMapPosts,
  listFriendsMapPosts,
  NYC_BOUNDS,
} from "@clickjournal/domain";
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

  const [posts, friendPosts] = await Promise.all([
    listMyMapPosts(userId),
    listFriendsMapPosts(userId),
  ]);

  const pins: MapPin[] = posts.map((p) => ({
    id: p.id,
    caption: p.caption,
    latitude: p.latitude,
    longitude: p.longitude,
    createdAt: p.createdAt.toISOString(),
    isOwner: true,
  }));

  const friendPins: MapPin[] = friendPosts.map((p) => ({
    id: p.id,
    caption: p.caption,
    latitude: p.latitude,
    longitude: p.longitude,
    createdAt: p.createdAt.toISOString(),
    isOwner: false,
    authorName: p.authorName,
    visibility: p.visibility,
  }));


return (
  <main className="relative h-svh w-full overflow-hidden">
    <MyMap
      pins={pins}
      friendPins={friendPins}
      bounds={NYC_BOUNDS}
      signOutAction={async () => {
        "use server";
        await signOut({ redirectTo: "/" });
      }}
    />
  </main>
);
}