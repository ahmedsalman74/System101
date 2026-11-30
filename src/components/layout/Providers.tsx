"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import type { Session } from "next-auth";
import { Toaster } from "sonner";
import { hydrateProgress, useProgress } from "@/store/progress";
import { syncProgress } from "@/server/actions";
import { useTheme } from "@/lib/theme";
import { CommandMenu } from "./CommandMenu";
import { Presence } from "./Presence";

/** When signed in: pull account progress once, then push local changes (debounced). */
function ProgressSync() {
  const { status } = useSession();
  const pushing = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    const toRows = () =>
      Object.entries(useProgress.getState().lessons).map(([slug, p]) => ({ slug, ...p }));

    const start = async () => {
      try {
        const server = await syncProgress(toRows());
        if (!cancelled) useProgress.getState().merge(server);
      } catch {
        /* offline or signed out: local progress still works */
      }
    };
    if (useProgress.persist.hasHydrated()) void start();
    const unHydrate = useProgress.persist.onFinishHydration(() => void start());

    const unSub = useProgress.subscribe((s, prev) => {
      if (s.lessons === prev.lessons) return;
      if (pushing.current) clearTimeout(pushing.current);
      pushing.current = setTimeout(() => void syncProgress(toRows()).catch(() => {}), 1200);
    });
    return () => {
      cancelled = true;
      unHydrate();
      unSub();
      if (pushing.current) clearTimeout(pushing.current);
    };
  }, [status]);

  return null;
}

export function Providers({ children, dir, session }: { children: ReactNode; dir: "ltr" | "rtl"; session: Session | null }) {
  const theme = useTheme();
  useEffect(() => {
    hydrateProgress();
  }, []);

  return (
    <SessionProvider session={session} key={session?.user?.id ?? "anon"}>
      {children}
      <ProgressSync />
      <Presence />
      <CommandMenu />
      <Toaster
        theme={theme ?? "light"}
        dir={dir}
        position={dir === "rtl" ? "bottom-left" : "bottom-right"}
        toastOptions={{
          classNames: {
            toast: "!rounded-2xl !border !border-line !bg-surface !text-fg !shadow-float !font-sans",
            description: "!text-muted",
          },
        }}
      />
    </SessionProvider>
  );
}
