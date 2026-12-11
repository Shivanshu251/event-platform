import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Skeleton } from "@/components/ui/skeleton";
import { EventWizard } from "@/components/utsav/EventWizard";
import { EmptyState } from "@/components/utsav/EmptyState";
import { useEventWithTickets } from "@/hooks/use-event";

export const Route = createFileRoute("/_authenticated/dashboard/events/$id/edit")({
  validateSearch: z.object({ step: z.number().optional() }),
  head: () => ({ meta: [{ title: "Edit event — UTSAV" }, { name: "description", content: "Edit your event." }, { property: "og:title", content: "Edit event — UTSAV" }, { property: "og:description", content: "Edit your event." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: EditEvent,
});

function EditEvent() {
  const { id } = Route.useParams();
  const { step } = Route.useSearch();
  const { userId } = Route.useRouteContext();
  const q = useEventWithTickets(id);
  if (q.isLoading) return <div className="mx-auto max-w-6xl space-y-4 px-4 py-8"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-4" /><Skeleton className="h-96 rounded-3xl" /></div>;
  if (!q.data) return <div className="mx-auto max-w-xl px-4 py-16"><EmptyState emoji="🔍" title="Event not found" text="It may have been deleted, or it belongs to another organization." /></div>;
  return <EventWizard key={q.data.event.id} event={q.data.event} tickets={q.data.tickets} userId={userId} initialStep={Math.min(5, Math.max(0, step ?? 0))} />;
}
