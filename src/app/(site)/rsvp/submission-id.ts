const STORAGE_KEY = "wedding-rsvp:last-attempt";
// A guest may come back weeks later to make sure the same reply went through.
// The server verifies all stored answers again before confirming a replay.
const RETRY_WINDOW_MS = 90 * 24 * 60 * 60 * 1000;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function createId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  // Older webviews support secure random bytes but lack randomUUID.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

// Save before sending so a reload after a lost response can retry the same
// request. Only a fingerprint, random ID, and timestamp go into browser storage.
export async function getSubmissionId(payload: string) {
  const id = createId();
  try {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
    const fingerprint = btoa(String.fromCharCode(...new Uint8Array(digest)));
    const now = Date.now();
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const previous = JSON.parse(saved);
        if (
          previous?.fingerprint === fingerprint &&
          typeof previous.id === "string" &&
          UUID_V4.test(previous.id) &&
          Number.isFinite(previous.time) &&
          previous.time <= now &&
          now - previous.time < RETRY_WINDOW_MS
        ) {
          return previous.id as string;
        }
      } catch {
        // Overwrite corrupt storage with this attempt.
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ id, fingerprint, time: now }));
  } catch {
    // Private browsing or an unsupported digest can leave only the in-memory retry ID.
  }
  return id;
}
