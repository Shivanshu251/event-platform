import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";

export function Logo({ tagline = false, size = "md" }: { tagline?: boolean; size?: "md" | "lg" }) {
  const big = size === "lg";
  return (
    <div className={tagline ? "flex flex-col items-center text-center" : ""}>
      <Link to="/" className="inline-flex items-center gap-2 font-heading font-bold tracking-tight text-foreground">
        <span className={`grid place-items-center rounded-xl bg-primary text-primary-foreground ${big ? "size-12" : "size-8"}`}>
          <Sparkles className={big ? "size-6" : "size-4"} />
        </span>
        <span className={big ? "text-5xl" : "text-2xl"}>UTSAV</span>
      </Link>
      {tagline && <p className="mt-2 text-muted-foreground">Let's make some unforgettable memories</p>}
    </div>
  );
}
