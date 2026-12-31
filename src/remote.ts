import { createClient } from "@supabase/supabase-js";
import type { Item } from "./core/sync.ts";

// Both of these are public: they are in every copy of the page. What keeps the list private is that the
// server only answers someone who is signed in and on its own list of people.
const client = createClient("https://cmwkwdnjdffvsxdwaruf.supabase.co", "sb_publishable__kqscbkle7kmn2LwV_AgGg_PKSxw-Yg", { auth: { flowType: "pkce" } });

export class Refused extends Error {}

export async function send(items: readonly Item[]): Promise<unknown> {
  const reply = await client.rpc("todo_sync", { p_items: items }).abortSignal(AbortSignal.timeout(20_000));
  if (reply.error) throw reply.error.code === "42501" ? new Refused(reply.error.message) : new Error(reply.error.message);
  return reply.data as unknown;
}

export async function signIn(): Promise<void> {
  const { error } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  await client.auth.signOut({ scope: "local" });
}

export function whenSignedIn(tell: (signedIn: boolean) => void): void {
  client.auth.onAuthStateChange((_event, session) => { tell(session !== null); });
}
