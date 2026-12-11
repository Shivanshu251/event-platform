import type { ReactNode } from "react";

export function EmptyState({ emoji, title, text, action }: { emoji: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-border bg-card/60 p-10 text-center">
      <div className="text-5xl" aria-hidden>{emoji}</div>
      <h3 className="mt-3 text-lg font-semibold">{title}</h3>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
