"use client";

import { DropdownMenu } from "radix-ui";
import { LogOut, User } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { signOutAction } from "@/server/actions";
import { buttonStyles } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function Avatar({ name, image, className }: { name?: string | null; image?: string | null; className?: string }) {
  const initials = (name ?? "?")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt="" referrerPolicy="no-referrer" className={cn("h-9 w-9 rounded-full object-cover", className)} />
  ) : (
    <span className={cn("flex h-9 w-9 items-center justify-center rounded-full bg-primary-fill text-sm font-semibold text-primary-on", className)}>
      {initials}
    </span>
  );
}

export function UserMenu() {
  const { data, status } = useSession();
  const t = useTranslations("nav");
  const pathname = usePathname();

  if (status === "loading") return <span className="h-10 w-10 animate-pulse rounded-full bg-surface-2" aria-hidden />;

  if (!data?.user) {
    return (
      <Link
        href={`/signin?callbackUrl=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname : pathname)}`}
        className={buttonStyles({ variant: "primary", size: "sm", className: "h-10 px-4" })}
      >
        {t("signIn")}
      </Link>
    );
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="cursor-pointer rounded-full ring-2 ring-transparent transition hover:ring-primary/40"
        aria-label={t("account")}
      >
        <Avatar name={data.user.name} image={data.user.image} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-56 rounded-2xl border border-line bg-surface p-1.5 text-fg shadow-float"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold">{data.user.name}</p>
            <p className="truncate text-xs text-muted">{data.user.email}</p>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item asChild>
            <Link href="/account" className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm outline-none data-[highlighted]:bg-surface-2">
              <User className="h-4 w-4 text-muted" aria-hidden />
              {t("account")}
            </Link>
          </DropdownMenu.Item>
          <form action={signOutAction}>
            <input type="hidden" name="redirectTo" value="/" />
            <DropdownMenu.Item asChild>
              <button type="submit" className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm outline-none data-[highlighted]:bg-surface-2">
                <LogOut className="h-4 w-4 text-muted" aria-hidden />
                {t("signOut")}
              </button>
            </DropdownMenu.Item>
          </form>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
