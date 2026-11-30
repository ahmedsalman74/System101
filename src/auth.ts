import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { upsertUser } from "@/server/db";

/**
 * Google sign-in via Auth.js v5. Config is built per request because on
 * Cloudflare Workers secrets (AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET / AUTH_SECRET)
 * are only available while handling a request.
 */
export const googleEnabled = () => !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

/** Local-only demo account so signed-in features can be tried without OAuth. Never in production. */
export const devLoginEnabled = () => process.env.NODE_ENV !== "production" && process.env.AUTH_DEV_LOGIN === "true";

declare module "next-auth" {
  interface Session {
    user: { id: string; name?: string | null; email?: string | null; image?: string | null };
  }
}

function config(): NextAuthConfig {
  const providers: NextAuthConfig["providers"] = [];
  if (googleEnabled()) providers.push(Google({ authorization: { params: { prompt: "select_account" } } }));
  if (devLoginEnabled()) {
    providers.push(
      Credentials({
        id: "demo",
        name: "Demo account",
        credentials: {},
        authorize: async () => ({ id: "demo-learner", name: "Demo learner", email: "demo@system101.local" }),
      }),
    );
  }
  return {
    providers,
    session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
    trustHost: true,
    pages: { signIn: "/en/signin", error: "/en/signin" },
    callbacks: {
      async jwt({ token, account, user }) {
        if (account) {
          const uid = `${account.provider}:${account.providerAccountId}`;
          token.uid = uid;
          await upsertUser({ id: uid, email: user?.email, name: user?.name, image: user?.image });
        }
        return token;
      },
      session({ session, token }) {
        if (token.uid) session.user.id = token.uid as string;
        return session;
      },
    },
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => config());

/** The signed-in user's id, or null. */
export async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}
