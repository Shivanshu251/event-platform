import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, CalendarDays, ShieldAlert, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatTile } from "@/components/utsav/StatTile";
import { StatusBadge } from "@/components/utsav/StatusBadge";
import { EmptyState } from "@/components/utsav/EmptyState";
import { useIsAdmin } from "@/components/utsav/AppHeader";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/event-types";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — UTSAV" }, { name: "description", content: "Platform administration." }, { property: "og:title", content: "Admin — UTSAV" }, { property: "og:description", content: "Platform administration." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Admin,
});

function Admin() {
  const qc = useQueryClient();
  const admin = useIsAdmin();
  const enabled = admin.data === true;
  const stats = useQuery({ queryKey: ["admin-stats"], enabled, queryFn: async () => (await supabase.rpc("admin_stats")).data as { orgs: number; events: number; registrations: number } | null });
  const orgs = useQuery({ queryKey: ["admin-orgs"], enabled, queryFn: async () => (await supabase.from("organizations").select("*").order("created_at", { ascending: false })).data ?? [] });
  const events = useQuery({ queryKey: ["admin-events"], enabled, queryFn: async () => (await supabase.from("events").select("id,name,slug,status,date,registered_count,org_id").order("created_at", { ascending: false })).data ?? [] });

  if (admin.isLoading) return <div className="mx-auto max-w-6xl px-4 py-8"><Skeleton className="h-64 rounded-3xl" /></div>;
  if (!enabled) return <div className="mx-auto max-w-xl px-4 py-16"><EmptyState emoji="🔐" title="Admins only" text="Your account doesn't have admin access." action={<Button asChild><Link to="/dashboard">Back to dashboard</Link></Button>} /></div>;
  const orgName = (id: string) => orgs.data?.find((o) => o.id === id)?.name ?? "—";

  async function toggleOrg(id: string, is_active: boolean) {
    const { error } = await supabase.from("organizations").update({ is_active }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(is_active ? "Organization activated" : "Organization deactivated"); qc.invalidateQueries({ queryKey: ["admin-orgs"] });
  }
  async function setEventStatus(id: string, status: string) {
    const { error } = await supabase.from("events").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(status === "taken_down" ? "Event taken down" : "Event restored"); qc.invalidateQueries({ queryKey: ["admin-events"] });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <h1 className="text-3xl font-bold">Admin panel</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Organizations" value={stats.data?.orgs ?? "…"} icon={Building2} tone="lavender" />
        <StatTile label="Events" value={stats.data?.events ?? "…"} icon={CalendarDays} tone="yellow" />
        <StatTile label="Registrations" value={stats.data?.registrations ?? "…"} icon={Users} tone="mint" />
      </div>
      <Tabs defaultValue="orgs">
        <TabsList><TabsTrigger value="orgs">Organizations</TabsTrigger><TabsTrigger value="events">Events</TabsTrigger></TabsList>
        <TabsContent value="orgs" className="mt-4 space-y-2">
          {orgs.isLoading ? <Skeleton className="h-40" /> : orgs.data?.map((o) => (
            <div key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-card p-4 shadow-soft">
              <div className="min-w-0"><p className="truncate font-semibold">{o.name}</p><p className="truncate text-sm text-muted-foreground">{o.email}</p></div>
              <label className="flex items-center gap-2 text-sm font-semibold">{o.is_active ? "Active" : "Inactive"}<Switch checked={o.is_active} onCheckedChange={(c) => toggleOrg(o.id, c)} /></label>
            </div>
          ))}
        </TabsContent>
        <TabsContent value="events" className="mt-4 space-y-2">
          {events.isLoading ? <Skeleton className="h-40" /> : events.data?.map((e) => (
            <div key={e.id} className="grid gap-3 rounded-2xl bg-card p-4 shadow-soft sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0"><div className="flex items-center gap-2"><p className="truncate font-semibold">{e.name}</p><StatusBadge status={e.status} /></div><p className="text-sm text-muted-foreground">{orgName(e.org_id)} · {formatDate(e.date)} · {e.registered_count} registrations</p></div>
              {e.status === "taken_down"
                ? <Button size="sm" variant="outline" onClick={() => setEventStatus(e.id, "draft")}>Restore as draft</Button>
                : <Button size="sm" variant="destructive" onClick={() => setEventStatus(e.id, "taken_down")}><ShieldAlert /> Take down</Button>}
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
