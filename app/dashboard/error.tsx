"use client";

import { CloudOff, RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center rounded-3xl border bg-card/80 px-6 py-14 text-center backdrop-blur-xl">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <CloudOff className="size-7" />
      </div>
      <p className="mt-4 text-lg font-semibold">Couldn&apos;t load your habits</p>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">It&apos;s probably temporary. Give it another go.</p>
      <Button variant="outline" onClick={() => retry()} className="gap-2 rounded-xl">
        <RotateCw /> Try again
      </Button>
    </div>
  );
}
