export type AuthSyncMessage =
  | { type: "LOGOUT"; sourceId: string; timestamp: number }
  | { type: "SESSION_REVOKED"; sourceId: string; timestamp: number }
  | { type: "SESSION_UPDATED"; sourceId: string; timestamp: number };

const AUTH_CHANNEL_NAME = "equimeal_auth_sync";
const REFRESH_LOCK_NAME = "equimeal_auth_refresh";

const tabInstanceId =
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `tab-${Math.random().toString(36).slice(2)}`;

let channel: BroadcastChannel | null = null;
let inTabFallbackQueue: Promise<unknown> = Promise.resolve();

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }
  if (!channel) {
    channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
  }
  return channel;
}

/**
 * Reports whether the current runtime supports true cross-tab mutual exclusion via Web Locks API.
 * An in-tab promise queue can never serialize concurrent requests across separate tabs.
 */
export function supportsCrossTabRefreshLock(): boolean {
  return (
    typeof navigator !== "undefined" &&
    "locks" in navigator &&
    typeof navigator.locks?.request === "function"
  );
}

/**
 * Executes a refresh task under a true cross-tab Web Lock when supported.
 * When Web Locks are unavailable (e.g., jsdom or legacy browsers), falls back explicitly to an
 * in-tab mutex ONLY without pretending cross-tab exclusivity exists.
 */
export async function withRefreshSerialization<T>(
  task: () => Promise<T>
): Promise<{ result: T; coordinatedCrossTab: boolean }> {
  if (supportsCrossTabRefreshLock()) {
    const result = await navigator.locks.request(REFRESH_LOCK_NAME, { mode: "exclusive" }, task);
    return { result, coordinatedCrossTab: true };
  }

  const previous = inTabFallbackQueue.catch(() => undefined);
  const current = previous.then(() => task());
  inTabFallbackQueue = current.catch(() => undefined);
  const result = await current;
  return { result, coordinatedCrossTab: false };
}

export async function withCrossTabRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  const { result } = await withRefreshSerialization(task);
  return result;
}

export function broadcastAuthSyncEvent(type: AuthSyncMessage["type"]): void {
  const bc = getChannel();
  if (!bc) {
    return;
  }
  const message: AuthSyncMessage = {
    type,
    sourceId: tabInstanceId,
    timestamp: Date.now(),
  };
  bc.postMessage(message);
}

export function subscribeAuthSyncEvents(listener: (message: AuthSyncMessage) => void): () => void {
  const bc = getChannel();
  if (!bc) {
    return () => {};
  }

  const handler = (event: MessageEvent<AuthSyncMessage>) => {
    const data = event.data;
    if (!data || typeof data.type !== "string" || data.sourceId === tabInstanceId) {
      return;
    }
    // Enforce zero-secret broadcast: ignore unexpected payloads.
    if (
      data.type === "LOGOUT" ||
      data.type === "SESSION_REVOKED" ||
      data.type === "SESSION_UPDATED"
    ) {
      listener(data);
    }
  };

  bc.addEventListener("message", handler);
  return () => {
    bc.removeEventListener("message", handler);
  };
}

export function closeAuthSyncChannelForTests(): void {
  if (channel) {
    channel.close();
    channel = null;
  }
}
