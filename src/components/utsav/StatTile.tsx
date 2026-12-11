import type { LucideIcon } from "lucide-react";

const TONES = { pink: "bg-pink", yellow: "bg-yellow", blue: "bg-blue", mint: "bg-mint", lavender: "bg-lavender" } as const;
export type Tone = keyof typeof TONES;

export function StatTile({ label, value, icon: Icon, tone }: { label: string; value: string | number; icon: LucideIcon; tone: Tone }) {
  return (
    <div className={`${TONES[tone]} rounded-2xl p-5 shadow-soft`}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-muted-foreground">{label}</p>
        <span className="grid size-9 place-items-center rounded-xl bg-card/70"><Icon className="size-5 text-primary" /></span>
      </div>
      <p className="mt-3 font-heading text-3xl font-bold">{value}</p>
    </div>
  );
}
