import { createFileRoute, Link, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { EventPageRenderer } from "@/components/utsav/EventPageRenderer";
import { RegistrationPanel } from "@/components/utsav/RegistrationPanel";
import { Button } from "@/components/ui/button";
import { parseFormFields, parsePageConfig } from "@/lib/event-types";

const eventQuery = (slug: string) => queryOptions({
  queryKey: ["public-event", slug],
  queryFn: async () => {
    const { data: event, error } = await supabase.from("events").select("*").eq("slug", slug).in("status", ["published", "closed"]).maybeSingle();
    if (error) throw new Error(error.message);
    if (!event) throw notFound();
    const { data: tickets } = await supabase.from("ticket_categories").select("*").eq("event_id", event.id).order("sort_order");
    return { event, tickets: tickets ?? [] };
  },
});

export const Route = createFileRoute("/event/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(eventQuery(params.slug)),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Event — UTSAV" }, { name: "robots", content: "noindex" }] };
    const e = loaderData.event;
    const desc = (e.description ?? "Register for free on UTSAV.").slice(0, 160);
    const meta = [
      { title: `${e.name} — UTSAV` }, { name: "description", content: desc },
      { property: "og:title", content: e.name }, { property: "og:description", content: desc },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ];
    if (e.banner_url?.startsWith("https://")) meta.push({ property: "og:image", content: e.banner_url }, { name: "twitter:image", content: e.banner_url });
    return { meta };
  },
  component: PublicEvent,
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center bg-hero px-4 text-center">
      <div><p className="text-6xl">🔍</p><h1 className="mt-3 text-2xl font-bold">Event not found</h1><p className="mt-1 text-muted-foreground">This link may be wrong, or the event isn't published.</p><Button asChild className="mt-5"><Link to="/">Go home</Link></Button></div>
    </div>
  ),
  errorComponent: EventError,
});

function EventError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div><p className="text-5xl">😵</p><h1 className="mt-3 text-xl font-bold">Couldn't load this event</h1><Button className="mt-4" onClick={() => { router.invalidate(); reset(); }}>Try again</Button></div>
    </div>
  );
}

function PublicEvent() {
  const { slug } = Route.useParams();
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(eventQuery(slug));
  const { event, tickets } = data;
  return (
    <EventPageRenderer event={event} tickets={tickets} config={parsePageConfig(event.page_config)}
      registration={<RegistrationPanel event={event} tickets={tickets} fields={parseFormFields(event.form_fields)} onRegistered={() => qc.invalidateQueries({ queryKey: ["public-event", slug] })} />} />
  );
}
