import { ArrowRight, CalendarCheck, Check, Flame, Sparkles, Zap } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { BentoGrid, BentoGridItem } from "@/components/ui/bento-grid";
import { Spotlight } from "@/components/ui/spotlight-new";
import { TextGenerateEffect } from "@/components/ui/text-generate-effect";
import { cn } from "@/lib/utils";

// Signed-in users are redirected to /dashboard in proxy.ts.

const spotlight = {
  gradientFirst:
    "radial-gradient(68.54% 68.72% at 55.02% 31.46%, hsla(270, 100%, 80%, .10) 0, hsla(270, 100%, 60%, .03) 50%, hsla(270, 100%, 45%, 0) 80%)",
  gradientSecond:
    "radial-gradient(50% 50% at 50% 50%, hsla(270, 100%, 85%, .07) 0, hsla(270, 100%, 55%, .02) 80%, transparent 100%)",
  gradientThird:
    "radial-gradient(50% 50% at 50% 50%, hsla(30, 100%, 75%, .05) 0, hsla(30, 100%, 45%, .02) 80%, transparent 100%)",
};

const PREVIEW = [
  { name: "Morning run", color: "#10b981", week: [1, 1, 0, 1, 1, 1, 1], streak: 4, done: true },
  { name: "Read 10 pages", color: "#8b5cf6", week: [1, 1, 1, 1, 1, 1, 0], streak: 6, done: false },
  { name: "No phone after 10pm", color: "#f59e0b", week: [0, 1, 1, 0, 1, 1, 1], streak: 3, done: true },
];

export default function Home() {
  return (
    <div className="flex flex-col gap-24 pb-12">
      {/* Hero */}
      <section className="relative -mx-4 -mt-10 overflow-hidden px-4 pt-16 pb-8 sm:pt-24">
        <Spotlight {...spotlight} />
        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
          <span className="mb-6 inline-flex items-center gap-1.5 rounded-full border bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <Sparkles className="size-3.5 text-brand" />
            Small habits. Big change.
          </span>
          <h1 className="text-4xl leading-[1.1] font-semibold sm:text-6xl">
            Build habits that
            <br />
            <span className="text-gradient">actually stick.</span>
          </h1>
          <TextGenerateEffect
            words="Check off your day in one tap, watch your streaks grow, and see your whole week at a glance."
            className="mt-6 max-w-xl text-base text-muted-foreground sm:text-lg"
          />
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/sign-up"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 gap-2 rounded-xl border-0 bg-brand-gradient px-6 text-white shadow-lg shadow-brand/30 hover:opacity-90",
              )}
            >
              Get started free <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/sign-in"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 rounded-xl px-6")}
            >
              I have an account
            </Link>
          </div>
        </div>

        {/* Product preview */}
        <div className="relative z-10 mx-auto mt-16 max-w-md">
          <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-brand-gradient opacity-20 blur-3xl dark:opacity-25" />
          <div className="rounded-2xl border bg-card/80 p-4 shadow-2xl shadow-black/5 backdrop-blur-xl dark:shadow-black/40">
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-sm font-semibold">Today</span>
              <span className="text-xs text-muted-foreground">2 of 3 done</span>
            </div>
            <ul className="flex flex-col gap-2">
              {PREVIEW.map((h) => (
                <li key={h.name} className="flex items-center gap-3 rounded-xl border bg-background/60 px-3 py-2.5">
                  <span
                    className="flex size-6 items-center justify-center rounded-full border-2 text-white"
                    style={h.done ? { background: h.color, borderColor: h.color } : { borderColor: h.color }}
                  >
                    {h.done && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <span className="flex-1 truncate text-sm font-medium">{h.name}</span>
                  <span className="hidden gap-1 sm:flex">
                    {h.week.map((d, i) => (
                      <span
                        key={i}
                        className="size-2 rounded-full"
                        style={{ background: d ? h.color : "var(--border)" }}
                      />
                    ))}
                  </span>
                  <span className="flex items-center gap-0.5 text-xs font-semibold text-orange-500">
                    <Flame className="size-3.5" /> {h.streak}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="flex flex-col gap-8">
        <div className="text-center">
          <h2 className="text-2xl font-semibold sm:text-3xl">Everything you need. Nothing you don&apos;t.</h2>
          <p className="mt-2 text-muted-foreground">A habit tracker that gets out of your way.</p>
        </div>
        <BentoGrid className="max-w-4xl md:auto-rows-[15rem]">
          <BentoGridItem
            className="md:col-span-2 border-border bg-card dark:border-border dark:bg-card"
            title="One-tap check-ins"
            description="Tick a habit and it updates instantly, even on a slow connection."
            icon={<Zap className="size-5 text-brand" />}
            header={<FeatureHeader variant="checks" />}
          />
          <BentoGridItem
            className="border-border bg-card dark:border-border dark:bg-card"
            title="Streaks that motivate"
            description="Keep the flame alive. Miss today? Your streak waits until midnight."
            icon={<Flame className="size-5 text-orange-500" />}
            header={<FeatureHeader variant="streak" />}
          />
          <BentoGridItem
            className="md:col-span-3 border-border bg-card dark:border-border dark:bg-card"
            title="Your week at a glance"
            description="Seven dots per habit show exactly where you've been consistent, in your own time zone."
            icon={<CalendarCheck className="size-5 text-emerald-500" />}
            header={<FeatureHeader variant="week" />}
          />
        </BentoGrid>
      </section>

      {/* CTA */}
      <section className="relative mx-auto w-full max-w-4xl overflow-hidden rounded-3xl border bg-card px-6 py-12 text-center">
        <div aria-hidden className="absolute inset-0 bg-top-glow" />
        <div className="relative">
          <h2 className="text-2xl font-semibold sm:text-3xl">
            Start your first streak <span className="text-gradient">today.</span>
          </h2>
          <p className="mt-2 text-muted-foreground">Free, fast, and it takes ten seconds.</p>
          <Link
            href="/sign-up"
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-6 h-11 gap-2 rounded-xl border-0 bg-brand-gradient px-6 text-white shadow-lg shadow-brand/30 hover:opacity-90",
            )}
          >
            Get started <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

function FeatureHeader({ variant }: { variant: "checks" | "streak" | "week" }) {
  return (
    <div className="flex h-full min-h-24 flex-1 items-center justify-center rounded-lg border bg-muted/40 bg-grid p-4">
      {variant === "checks" && (
        <div className="flex gap-3">
          {["#10b981", "#8b5cf6", "#3b82f6", "#f43f5e"].map((c, i) => (
            <span
              key={c}
              className="flex size-10 items-center justify-center rounded-full border-2 text-white shadow-sm transition-transform group-hover/bento:scale-110"
              style={i < 3 ? { background: c, borderColor: c } : { borderColor: c }}
            >
              {i < 3 && <Check className="size-5" strokeWidth={3} />}
            </span>
          ))}
        </div>
      )}
      {variant === "streak" && (
        <div className="flex items-baseline gap-1">
          <Flame className="size-10 text-orange-500 drop-shadow-[0_0_12px_rgb(249_115_22/0.5)] transition-transform group-hover/bento:scale-110" />
          <span className="text-4xl font-bold tabular-nums">21</span>
          <span className="text-sm text-muted-foreground">days</span>
        </div>
      )}
      {variant === "week" && (
        <div className="grid grid-cols-7 gap-2 sm:gap-3">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <span className="text-[10px] font-medium text-muted-foreground">{d}</span>
              <span
                className={cn(
                  "size-5 rounded-full sm:size-6",
                  [0, 1, 2, 4, 5, 6].includes(i) ? "bg-brand-gradient" : "border-2 border-dashed border-border",
                )}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
