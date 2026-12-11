import { Link } from "@tanstack/react-router";
import { CalendarDays, Users } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { formatDate, type EventRow } from "@/lib/event-types";

const TONES = ["bg-pink", "bg-yellow", "bg-blue", "bg-mint", "bg-lavender"];

export function EventCard({ event, index = 0 }: { event: Pick<EventRow, "id" | "name" | "date" | "status" | "banner_url" | "registered_count" | "venue">; index?: number }) {
  return (
    <Link to="/dashboard/events/$id" params={{ id: event.id }} className="group block overflow-hidden rounded-2xl bg-card shadow-soft transition-transform hover:-translate-y-1">
      <div className={`aspect-[16/7] ${TONES[index % TONES.length]}`}>
        {event.banner_url ? <img src={event.banner_url} alt="" loading="lazy" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-4xl">🎉</div>}
      </div>
      <div className="space-y-2 p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <h3 className="truncate font-semibold">{event.name}</h3>
          <StatusBadge status={event.status} />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1"><CalendarDays className="size-4" />{formatDate(event.date)}</span>
          <span className="inline-flex items-center gap-1"><Users className="size-4" />{event.registered_count} registered</span>
        </div>
      </div>
    </Link>
  );
}
