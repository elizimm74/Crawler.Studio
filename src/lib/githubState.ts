// SERVER ONLY. A signed, 30-minute "state" for the one-click GitHub App setup, so GitHub's reply can
// only be accepted for the admin who started it. Signed with CREDENTIALS_KEY (the app's own secret
// doesn't exist yet at this point).
import crypto from "crypto";

const secret = () => process.env.CREDENTIALS_KEY || "";
const mac = (payload: string) => crypto.createHmac("sha256", secret()).update(`gh-manifest.${payload}`).digest("hex").slice(0, 32);

export function signManifestState(userId: string, now = Date.now()): string {
  return `${userId}.${now}.${mac(`${userId}.${now}`)}`;
}
export function verifyManifestState(state: string | null, userId: string, now = Date.now()): boolean {
  if (!state || !secret()) return false;
  const [uid, ts, m] = state.split(".");
  if (uid !== userId || !ts || !m || now - Number(ts) > 30 * 60_000 || Number(ts) > now + 60_000) return false;
  const want = mac(`${uid}.${ts}`);
  return m.length === want.length && crypto.timingSafeEqual(Buffer.from(m), Buffer.from(want));
}
