import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarCheck, CalendarPlus, PartyPopper, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatTile } from "@/components/utsav/StatTile";
import { EventCard } from "@/components/utsav/EventCard";
import { EmptyState } from "@/components/utsav/EmptyState";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({ meta: [{ title: "Dashboard — UTSAV" }, { name: "description", content: "Your UTSAV events at a glance." }, { property: "og:title", content: "Dashboard — UTSAV" }, { property: "og:description", content: "Your events at a glance." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { userId } = Route.useRouteContext();
  const org = useQuery({ queryKey: ["org", userId], queryFn: async () => (await supabase.from("organizations").select("name").eq("id", userId).maybeSingle()).data });
  const events = useQuery({
    queryKey: ["events", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("id,name,date,status,banner_url,registered_count,venue").eq("org_id", userId).order("date", { ascending: true, nullsFirst: false });
      if (error) throw error; return data;
    },
  });
  const recent = useQuery({
    queryKey: ["recent-regs", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("registrations").select("id,registration_code,email,created_at,answers,events!inner(name,org_id),ticket_categories(name)").eq("events.org_id", userId).order("created_at", { ascending: false }).limit(8);
      if (error) throw error; return data;
    },
  });
  const today = new Date().toISOString().slice(0, 10);
  const list = events.data ?? [];
  const upcoming = list.filter((e) => !e.date || e.date >= today);
  const past = list.filter((e) => e.date && e.date < today).reverse();
  const totalRegs = list.reduce((s, e) => s + e.registered_count, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div className="grid gap-4 rounded-3xl bg-hero p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-8">
        <div className="min-w-0">
          <p className="font-semibold text-muted-foreground">Hello{org.data?.name ? `, ${org.data.name}` : ""} 👋</p>
          <h1 className="text-3xl font-bold">Let's make some unforgettable memories</h1>
        </div>
        <Button asChild size="lg" className="rounded-full"><Link to="/dashboard/events/new"><CalendarPlus /> Create new event</Link></Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {events.isLoading ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />) : (<>
          <StatTile label="Total events" value={list.length} icon={PartyPopper} tone="pink" />
          <StatTile label="Active (published)" value={list.filter((e) => e.status === "published").length} icon={CalendarCheck} tone="mint" />
          <StatTile label="Total registrations" value={totalRegs} icon={Users} tone="blue" />
        </>)}
      </div>
      {events.error && <p className="rounded-xl bg-pink p-4 font-semibold">Couldn't load your events. Please refresh.</p>}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Tabs defaultValue="upcoming">
          <TabsList><TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger><TabsTrigger value="past">Past ({past.length})</TabsTrigger></TabsList>
          {(["upcoming", "past"] as const).map((tab) => {
            const items = tab === "upcoming" ? upcoming : past;
            return (
              <TabsContent key={tab} value={tab} className="mt-4">
                {events.isLoading ? <div className="grid gap-4 sm:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-60 rounded-2xl" />)}</div>
                  : items.length === 0 ? <EmptyState emoji={tab === "upcoming" ? "🎈" : "📸"} title={tab === "upcoming" ? "No upcoming events" : "No past events yet"} text={tab === "upcoming" ? "Create your first event and start collecting registrations." : "Events you've hosted will show up here."} action={tab === "upcoming" ? <Button asChild><Link to="/dashboard/events/new">Create event</Link></Button> : undefined} />
                  : <div className="grid gap-4 sm:grid-cols-2">{items.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}</div>}
              </TabsContent>
            );
          })}
        </Tabs>
        <div className="rounded-3xl bg-card p-5 shadow-soft">
          <h2 className="mb-3 text-lg font-bold">Recent registrations</h2>
          {recent.isLoading ? <div className="space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
            : (recent.data ?? []).length === 0 ? <EmptyState emoji="📝" title="No registrations yet" text="Share your event link to get sign-ups." />
            : <ul className="space-y-2">{recent.data!.map((r, i) => {
              const a = (r.answers ?? {}) as Record<string, unknown>;
              const name = typeof a["full_name"] === "string" ? a["full_name"] : r.email ?? r.registration_code;
              return (
                <li key={r.id} className={`${["bg-pink", "bg-yellow", "bg-blue", "bg-mint", "bg-lavender"][i % 5]} rounded-xl px-3 py-2`}>
                  <p className="truncate font-semibold">{name}</p>
                  <p className="truncate text-xs text-muted-foreground">{r.events.name} · {r.ticket_categories?.name ?? "—"} · {new Date(r.created_at).toLocaleDateString()}</p>
                </li>
              );
            })}</ul>}
        </div>
      </div>
    </div>
  );
}
