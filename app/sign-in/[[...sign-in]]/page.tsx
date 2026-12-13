import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignInPage() {
  return (
    <div className="relative flex flex-1 items-start justify-center py-8 sm:py-14">
      <div aria-hidden className="absolute top-10 left-1/2 -z-10 size-80 -translate-x-1/2 rounded-full bg-brand-gradient opacity-20 blur-3xl" />
      {/* <SignIn> reads the URL, which is request-time data under Cache Components. */}
      <Suspense fallback={<div className="h-[460px] w-full max-w-sm animate-pulse rounded-2xl border bg-card" />}>
        <SignIn />
      </Suspense>
    </div>
  );
}
