"use client";

import { Check, Loader2, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createHabit } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_HABIT_COLOR, HABIT_COLORS } from "@/lib/colors";

export function AddHabitForm() {
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(DEFAULT_HABIT_COLOR);
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    startTransition(async () => {
      try {
        const result = await createHabit(name, color);
        if (result.ok) {
          toast.success(`Added “${name.trim()}”`);
          setName("");
        } else toast.error(result.error);
      } catch {
        toast.error("Couldn't reach the server. Try again.");
      }
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-3 rounded-2xl border bg-card/80 p-3 shadow-sm backdrop-blur-xl"
    >
      <div className="flex gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add a habit, e.g. Read 10 pages"
          maxLength={100}
          aria-label="Habit name"
          className="h-11 rounded-xl border-transparent bg-muted/60 px-4 text-sm shadow-none focus-visible:bg-background dark:bg-muted/60"
        />
        <Button
          type="submit"
          disabled={isPending || !name.trim()}
          className="h-11 gap-1.5 rounded-xl border-0 bg-brand-gradient px-4 text-white shadow-md shadow-brand/25 hover:opacity-90"
        >
          {isPending ? <Loader2 className="animate-spin" /> : <Plus />}
          <span className="hidden sm:inline">{isPending ? "Adding" : "Add"}</span>
        </Button>
      </div>
      <div className="flex items-center gap-2 px-1" role="radiogroup" aria-label="Habit color">
        <span className="mr-1 text-xs text-muted-foreground">Color</span>
        {HABIT_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={color === c}
            aria-label={`Color ${c}`}
            onClick={() => setColor(c)}
            className="flex size-6 items-center justify-center rounded-full text-white transition-transform outline-none hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:scale-110"
            style={{ backgroundColor: c, boxShadow: color === c ? `0 0 0 2px var(--card), 0 0 0 4px ${c}` : undefined }}
          >
            {color === c && <Check className="size-3.5" strokeWidth={3} />}
          </button>
        ))}
      </div>
    </form>
  );
}
