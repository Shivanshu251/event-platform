import { createFileRoute, Link } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";
import { EventPageRenderer } from "@/components/utsav/EventPageRenderer";
import { RegistrationPanel } from "@/components/utsav/RegistrationPanel";
import { EmptyState } from "@/components/utsav/EmptyState";
import { useEventWithTickets } from "@/hooks/use-event";
import { parseFormFields, parsePageConfig } from "@/lib/event-types";

export const Route = createFileRoute("/_authenticated/dashboard/events/$id/preview")({
  head: () => ({ meta: [{ title: "Preview — UTSAV" }, { name: "robots", content: "noindex" }, { name: "description", content: "Event preview." }, { property: "og:title", content: "Preview — UTSAV" }, { property: "og:description", content: "Event preview." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Preview,
});

function Preview() {
  const { id } = Route.useParams();
  const q = useEventWithTickets(id);
  if (q.isLoading) return <Skeleton className="m-4 h-[80vh] rounded-3xl" />;
  if (!q.data) return <div className="mx-auto max-w-xl px-4 py-16"><EmptyState emoji="🔍" title="Event not found" /></div>;
  const { event, tickets } = q.data;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-center gap-3 bg-yellow px-4 py-2 text-sm font-semibold">
        Preview mode — this is exactly what visitors see{event.status !== "published" ? " (the event isn't published yet)" : ""}.
        <Link to="/dashboard/events/$id" params={{ id }} className="underline">Back to event</Link>
      </div>
      <EventPageRenderer event={event} tickets={tickets} config={parsePageConfig(event.page_config)} registration={<RegistrationPanel event={event} tickets={tickets} fields={parseFormFields(event.form_fields)} preview />} />
    </div>
  );
}
