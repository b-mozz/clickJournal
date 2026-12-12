
"use client";

import { useCallback, useEffect, useState } from "react";

type FriendUser = {
  id: string;
  username: string;
  name: string | null;
};

type FriendRelationship = {
  id: string;
  user: FriendUser;
};

type FriendshipData = {
  incoming: FriendRelationship[];
  outgoing: FriendRelationship[];
  friends: FriendRelationship[];
};

const EMPTY_FRIENDSHIPS: FriendshipData = {
  incoming: [],
  outgoing: [],
  friends: [],
};

function displayName(user: FriendUser) {
  return user.name?.trim() || user.username;
}

async function readResponse(response: Response) {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error?.message || "Something went wrong"
    );
  }

  return data;
}

export function FriendsPanel({
  onClose,
}: {
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<FriendUser[]>([]);
  const [relationships, setRelationships] =
    useState<FriendshipData>(EMPTY_FRIENDSHIPS);

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadFriends = useCallback(async () => {
    try {
      const response = await fetch("/api/friendships", {
        cache: "no-store",
      });

      const data = await readResponse(response);
      setRelationships(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load friends"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFriends();
  }, [loadFriends]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKey);

    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  async function searchUsers() {
    const term = query.trim();

    if (term.length < 2) {
      setError("Enter at least two characters.");
      return;
    }

    setSearching(true);
    setSearched(false);
    setUsers([]);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(
        `/api/users/search?q=${encodeURIComponent(term)}`,
        { cache: "no-store" }
      );

      const data = await readResponse(response);
      setUsers(data.users);
      setSearched(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Search failed"
      );
    } finally {
      setSearching(false);
    }
  }

  async function sendRequest(receiverId: string) {
    setBusyId(receiverId);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/friendships", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ receiverId }),
      });

      await readResponse(response);
      setMessage("Friend request sent!");
      await loadFriends();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send request"
      );
    } finally {
      setBusyId(null);
    }
  }

  async function respond(
    id: string,
    status: "ACCEPTED" | "DECLINED"
  ) {
    setBusyId(id);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(
        `/api/friendships/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      await readResponse(response);

      setMessage(
        status === "ACCEPTED"
          ? "Friend request accepted!"
          : "Friend request declined."
      );

      await loadFriends();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to respond to request"
      );
    } finally {
      setBusyId(null);
    }
  }

  function relationshipStatus(userId: string) {
    if (
      relationships.friends.some(
        (item) => item.user.id === userId
      )
    ) {
      return "Friends";
    }

    if (
      relationships.outgoing.some(
        (item) => item.user.id === userId
      )
    ) {
      return "Request sent";
    }

    if (
      relationships.incoming.some(
        (item) => item.user.id === userId
      )
    ) {
      return "Request received";
    }

    return null;
  }

  return (
    <aside
      aria-label="Friends"
      className="glass absolute z-30 overflow-y-auto rounded-xl p-5 text-white shadow-xl"
      style={{
        right: "12px",
        bottom: "12px",
        width: "min(420px, calc(100% - 24px))",
        maxHeight: "calc(100% - 100px)",
      }}
    >
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold">
            My Friends
          </h2>

          <p className="text-sm text-white/70">
            Explore your city together.
          </p>
        </div>

        <button
          type="button"
          aria-label="Close friends panel"
          onClick={onClose}
          className="size-11 rounded-full text-xl hover:bg-white/10"
        >
          ×
        </button>
      </div>

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void searchUsers();
        }}
      >
        <input
          aria-label="Search users"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={80}
          placeholder="Find friends by name..."
          className="min-w-0 flex-1 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/50"
        />

        <button
          type="submit"
          disabled={searching}
          className="min-h-11 rounded-lg bg-signal px-3 text-sm font-medium text-on-signal disabled:opacity-50"
        >
          {searching ? "..." : "Search"}
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-red-500/20 p-3 text-sm text-red-100"
        >
          {error}
        </p>
      )}

      {message && (
        <p
          role="status"
          className="mt-3 rounded-lg bg-green-500/20 p-3 text-sm text-green-100"
        >
          {message}
        </p>
      )}

      {searched && (
        <section className="mt-5">
          <h3 className="mb-2 font-semibold">
            Search results
          </h3>

          {users.length === 0 && (
            <p className="text-sm text-white/60">
              No users found.
            </p>
          )}

          {users.map((user) => {
            const status = relationshipStatus(user.id);

            return (
              <div
                key={user.id}
                className="mb-2 flex items-center gap-3 rounded-lg bg-white/5 p-3"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15 font-semibold">
                  {displayName(user)[0]?.toUpperCase()}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {displayName(user)}
                  </p>
                </div>

                {status ? (
                  <span className="text-xs text-white/60">
                    {status}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => void sendRequest(user.id)}
                    className="min-h-10 shrink-0 rounded-full bg-signal px-3 text-xs font-medium text-on-signal disabled:opacity-50"
                  >
                    {busyId === user.id
                      ? "Sending..."
                      : "+ Add friend"}
                  </button>
                )}
              </div>
            );
          })}
        </section>
      )}

      <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4">
        <h3 className="font-semibold">
          Incoming requests
        </h3>

        <button
          type="button"
          onClick={() => void loadFriends()}
          className="rounded-md px-2 py-2 text-xs text-white/70 hover:bg-white/10"
        >
          Refresh
        </button>
      </div>

      {loading && (
        <p className="mt-2 text-sm text-white/60">
          Loading friends...
        </p>
      )}

      {!loading && relationships.incoming.length === 0 && (
        <p className="mt-2 text-sm text-white/60">
          No pending requests.
        </p>
      )}

      {relationships.incoming.map((item) => (
        <div
          key={item.id}
          className="mt-2 rounded-lg bg-white/5 p-3"
        >
          <p className="mb-2 text-sm font-medium">
            {displayName(item.user)}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={busyId !== null}
              onClick={() => void respond(item.id, "ACCEPTED")}
              className="min-h-10 rounded-lg bg-signal px-4 text-sm text-on-signal disabled:opacity-50"
            >
              Accept
            </button>

            <button
              type="button"
              disabled={busyId !== null}
              onClick={() => void respond(item.id, "DECLINED")}
              className="min-h-10 rounded-lg border border-white/25 px-4 text-sm disabled:opacity-50"
            >
              Decline
            </button>
          </div>
        </div>
      ))}

      <section className="mt-5 border-t border-white/15 pt-4">
        <h3 className="font-semibold">
          My friends ({relationships.friends.length})
        </h3>

        {!loading && relationships.friends.length === 0 && (
          <p className="mt-2 text-sm text-white/60">
            Your accepted friends will appear here.
          </p>
        )}

        {relationships.friends.map((item) => (
          <div
            key={item.id}
            className="mt-2 flex items-center gap-3 rounded-lg bg-white/5 p-3"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15">
              {displayName(item.user)[0]?.toUpperCase()}
            </div>

            <p className="truncate text-sm">
              {displayName(item.user)}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-5 border-t border-white/15 pt-4">
        <h3 className="font-semibold">
          Sent requests
        </h3>

        {!loading && relationships.outgoing.length === 0 && (
          <p className="mt-2 text-sm text-white/60">
            No outstanding requests.
          </p>
        )}

        {relationships.outgoing.map((item) => (
          <div
            key={item.id}
            className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-white/5 p-3"
          >
            <p className="truncate text-sm">
              {displayName(item.user)}
            </p>

            <span className="shrink-0 text-xs text-white/60">
              Pending
            </span>
          </div>
        ))}
      </section>
    </aside>
  );
}