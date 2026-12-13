import { Show, UserButton } from "@clerk/nextjs";
import { Flame } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl supports-[backdrop-filter]:bg-background/55">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4">
        <Link href="/" className="group flex items-center gap-2.5 font-semibold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-gradient text-white shadow-lg shadow-brand/25 transition-transform group-hover:-rotate-6">
            <Flame className="size-4.5" strokeWidth={2.5} />
          </span>
          <span className="text-lg tracking-tight">Habitly</span>
        </Link>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {/* Auth state is request-time data, so it streams in behind a placeholder. */}
          <Suspense fallback={<div className="size-8 rounded-full bg-muted" />}>
            <Show
              when="signed-in"
              fallback={
                <Link href="/sign-in" className={buttonVariants({ variant: "ghost" })}>
                  Sign in
                </Link>
              }
            >
              <div className="flex size-8 items-center justify-center">
                <UserButton />
              </div>
            </Show>
          </Suspense>
        </div>
      </div>
    </header>
  );
}
