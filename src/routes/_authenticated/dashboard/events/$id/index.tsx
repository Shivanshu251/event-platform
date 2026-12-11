import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Copy, Download, ExternalLink, Eye, FileEdit, LayoutTemplate, Lock, Rocket, Search, Share2, Ticket, Trash2, Undo2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { StatTile } from "@/components/utsav/StatTile";
import { StatusBadge } from "@/components/utsav/StatusBadge";
import { EmptyState } from "@/components/utsav/EmptyState";
import { supabase } from "@/integrations/supabase/client";
import { useEventWithTickets } from "@/hooks/use-event";
import { formatDate, parseFormFields, type RegistrationRow } from "@/lib/event-types";
import { toCsv } from "@/lib/csv";

export const Route = createFileRoute("/_authenticated/dashboard/events/$id/")({
  head: () => ({ meta: [{ title: "Manage event — UTSAV" }, { name: "description", content: "Manage your event and participants." }, { property: "og:title", content: "Manage event — UTSAV" }, { property: "og:description", content: "Manage your event." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ManageEvent,
});

const PAGE = 10;
const TONES = ["bg-pink", "bg-yellow", "bg-blue", "bg-mint", "bg-lavender"];

function ManageEvent() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const q = useEventWithTickets(id);
  const regs = useQuery({
    queryKey: ["regs", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("registrations").select("*").eq("event_id", id).order("created_at", { ascending: false }).limit(5000);
      if (error) throw error; return data;
    },
  });
  const [search, setSearch] = useState("");
  const [ticket, setTicket] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<RegistrationRow | null>(null);

  const fields = parseFormFields(q.data?.event.form_fields);
  const ticketName = (tid: string | null) => q.data?.tickets.find((t) => t.id === tid)?.name ?? "—";
  const nameKey = fields.find((f) => f.key === "full_name")?.key ?? fields.find((f) => f.type === "text")?.key;
  const phoneKey = fields.find((f) => f.type === "phone")?.key;

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (regs.data ?? []).filter((r) => {
      const a = r.answers as Record<string, unknown>;
      if (ticket !== "all" && r.ticket_category_id !== ticket) return false;
      const d = r.created_at.slice(0, 10);
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (!s) return true;
      return [r.email, r.registration_code, nameKey ? a[nameKey] : "", phoneKey ? a[phoneKey] : ""].some((v) => String(v ?? "").toLowerCase().includes(s));
    });
  }, [regs.data, search, ticket, from, to, nameKey, phoneKey]);

  const chart = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of [...(regs.data ?? [])].reverse()) { const d = r.created_at.slice(0, 10); m.set(d, (m.get(d) ?? 0) + 1); }
    let total = 0;
    return [...m.entries()].map(([date, n]) => ({ date: date.slice(5), total: (total += n) }));
  }, [regs.data]);

  if (q.isLoading) return <div className="mx-auto max-w-7xl space-y-4 px-4 py-8"><Skeleton className="h-10 w-1/3" /><div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div><Skeleton className="h-96 rounded-3xl" /></div>;
  if (!q.data) return <div className="mx-auto max-w-xl px-4 py-16"><EmptyState emoji="🔍" title="Event not found" text="It may have been deleted." action={<Button asChild><Link to="/dashboard">Back to dashboard</Link></Button>} /></div>;
  const { event, tickets } = q.data;
  const link = typeof window !== "undefined" ? `${window.location.origin}/event/${event.slug}` : `/event/${event.slug}`;
  const capacity = event.max_registrations ?? tickets.reduce((s, t) => s + t.quantity, 0);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const rows = filtered.slice(page * PAGE, page * PAGE + PAGE);

  async function setStatus(status: string, msg: string) {
    const { error } = await supabase.from("events").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(msg); qc.invalidateQueries();
  }
  async function remove() {
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Event deleted"); qc.invalidateQueries(); navigate({ to: "/dashboard" });
  }
  function exportCsv() {
    const header = ["Registration ID", "Ticket", "Registered at", ...fields.map((f) => f.label)];
    const body = filtered.map((r) => { const a = r.answers as Record<string, unknown>; return [r.registration_code, ticketName(r.ticket_category_id), new Date(r.created_at).toLocaleString(), ...fields.map((f) => { const v = a[f.key]; return Array.isArray(v) ? v.join("; ") : String(v ?? ""); })]; });
    const blob = new Blob([toCsv([header, ...body])], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${event.slug}-participants.csv`; document.body.appendChild(a); a.click(); a.remove();
  }
  async function share() {
    if (navigator.share) { try { await navigator.share({ title: event.name, url: link }); } catch { /* cancelled */ } }
    else { await navigator.clipboard.writeText(link); toast.success("Link copied"); }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="min-w-0">
          <Link to="/dashboard" className="text-sm font-semibold text-muted-foreground hover:text-foreground">← Dashboard</Link>
          <div className="mt-1 flex flex-wrap items-center gap-3"><h1 className="truncate text-3xl font-bold">{event.name}</h1><StatusBadge status={event.status} /></div>
          <p className="text-muted-foreground">{formatDate(event.date)} · {event.mode === "online" ? "Online" : event.venue || "Venue TBA"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {event.status === "draft" && <Button onClick={() => setStatus("published", "Published! 🎉")}><Rocket /> Publish</Button>}
          {event.status === "published" && <><Button variant="outline" onClick={() => setStatus("draft", "Unpublished")}><Undo2 /> Unpublish</Button><Button variant="outline" onClick={() => setStatus("closed", "Registrations closed")}><Lock /> Close registrations</Button></>}
          {event.status === "closed" && <Button onClick={() => setStatus("published", "Registrations reopened")}><Rocket /> Reopen</Button>}
          <Button asChild variant="outline"><Link to="/dashboard/events/$id/preview" params={{ id }}><Eye /> Preview</Link></Button>
        </div>
      </div>

      {event.status === "taken_down" && <p className="rounded-2xl bg-pink p-4 font-semibold">This event was taken down by a platform admin and is hidden from visitors.</p>}

      <div className="rounded-2xl bg-lavender p-4">
        <p className="text-sm font-bold">Public link</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <code className="truncate rounded-xl bg-card px-3 py-2 text-sm">{link}</code>
          <div className="flex gap-2">
            <Button variant="outline" className="bg-card" onClick={async () => { await navigator.clipboard.writeText(link); toast.success("Link copied"); }}><Copy /> Copy link</Button>
            <Button variant="outline" className="bg-card" onClick={share}><Share2 /> Share</Button>
            {event.status !== "draft" && <Button asChild variant="outline" className="bg-card"><a href={link} target="_blank" rel="noreferrer" aria-label="Open public page"><ExternalLink /></a></Button>}
          </div>
        </div>
        {event.status === "draft" && <p className="mt-2 text-xs text-muted-foreground">Visitors can open this link once you publish.</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary" size="sm"><Link to="/dashboard/events/$id/edit" params={{ id }} search={{ step: 0 }}><FileEdit /> Edit details</Link></Button>
        <Button asChild variant="secondary" size="sm"><Link to="/dashboard/events/$id/edit" params={{ id }} search={{ step: 3 }}><LayoutTemplate /> Edit landing page</Link></Button>
        <Button asChild variant="secondary" size="sm"><Link to="/dashboard/events/$id/edit" params={{ id }} search={{ step: 2 }}><Ticket /> Edit tickets</Link></Button>
        <Button asChild variant="secondary" size="sm"><Link to="/dashboard/events/$id/edit" params={{ id }} search={{ step: 4 }}><FileEdit /> Edit form</Link></Button>
        <AlertDialog>
          <AlertDialogTrigger asChild><Button variant="destructive" size="sm"><Trash2 /> Delete event</Button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader><AlertDialogTitle>Delete "{event.name}"?</AlertDialogTitle><AlertDialogDescription>This removes the event, its page and all {event.registered_count} registrations. This can't be undone.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>Keep it</AlertDialogCancel><AlertDialogAction onClick={remove}>Delete forever</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Total registrations" value={event.registered_count} icon={Users} tone="pink" />
        <StatTile label="Seats remaining" value={Math.max(0, capacity - event.registered_count)} icon={Ticket} tone="mint" />
        <StatTile label="Ticket categories" value={tickets.length} icon={LayoutTemplate} tone="blue" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-3xl bg-card p-5 shadow-soft">
          <h2 className="mb-3 font-bold">Per ticket category</h2>
          <div className="space-y-3">{tickets.map((t, i) => (
            <div key={t.id}><div className="flex justify-between text-sm font-semibold"><span>{t.name}</span><span>{t.registered_count} / {t.quantity}</span></div>
              <div className="mt-1 h-3 overflow-hidden rounded-full bg-muted"><div className={`h-full ${TONES[i % 5]} border-r-4 border-primary`} style={{ width: `${Math.min(100, (t.registered_count / Math.max(1, t.quantity)) * 100)}%` }} /></div></div>
          ))}</div>
        </div>
        <div className="rounded-3xl bg-card p-5 shadow-soft">
          <h2 className="mb-3 font-bold">Registrations over time</h2>
          {chart.length < 1 ? <p className="py-10 text-center text-sm text-muted-foreground">No data yet 📈</p> : (
            <div className="h-48"><ResponsiveContainer><LineChart data={chart}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="date" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip /><Line type="monotone" dataKey="total" stroke="var(--primary)" strokeWidth={3} dot={false} /></LineChart></ResponsiveContainer></div>
          )}
        </div>
      </div>

      <div className="rounded-3xl bg-card p-5 shadow-soft">
        <div className="mb-4 grid gap-2 md:grid-cols-[minmax(0,1fr)_180px_150px_150px_auto]">
          <div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search name, email or phone" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} /></div>
          <Select value={ticket} onValueChange={(v) => { setTicket(v); setPage(0); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All tickets</SelectItem>{tickets.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent></Select>
          <Input type="date" aria-label="From date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(0); }} />
          <Input type="date" aria-label="To date" value={to} onChange={(e) => { setTo(e.target.value); setPage(0); }} />
          <Button variant="outline" onClick={exportCsv} disabled={!filtered.length}><Download /> CSV</Button>
        </div>
        {regs.isLoading ? <div className="space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
          : filtered.length === 0 ? <EmptyState emoji="🙌" title={regs.data?.length ? "No matches" : "No participants yet"} text={regs.data?.length ? "Try a different search or filter." : "Share your link to start collecting registrations."} />
          : (<>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="p-2">ID</th><th className="p-2">Name</th><th className="p-2">Email</th><th className="p-2">Ticket</th><th className="p-2">Date</th></tr></thead>
                <tbody>{rows.map((r) => { const a = r.answers as Record<string, unknown>; return (
                  <tr key={r.id} className="cursor-pointer border-b border-border hover:bg-muted" onClick={() => setOpen(r)}>
                    <td className="p-2 font-mono font-bold text-primary">{r.registration_code}</td>
                    <td className="p-2">{String((nameKey && a[nameKey]) || "—")}</td>
                    <td className="p-2">{r.email ?? "—"}</td>
                    <td className="p-2">{ticketName(r.ticket_category_id)}</td>
                    <td className="whitespace-nowrap p-2">{new Date(r.created_at).toLocaleDateString()}</td>
                  </tr>); })}</tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{filtered.length} participant{filtered.length === 1 ? "" : "s"}</span>
              <div className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button><span>{page + 1} / {pages}</span><Button size="sm" variant="outline" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</Button></div>
            </div>
          </>)}
      </div>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="overflow-y-auto">
          {open && (<>
            <SheetHeader><SheetTitle className="font-mono text-primary">{open.registration_code}</SheetTitle></SheetHeader>
            <dl className="mt-4 space-y-3 px-4">
              <div className="rounded-xl bg-mint p-3"><dt className="text-xs font-bold uppercase text-muted-foreground">Ticket</dt><dd className="font-semibold">{ticketName(open.ticket_category_id)}</dd></div>
              <div className="rounded-xl bg-blue p-3"><dt className="text-xs font-bold uppercase text-muted-foreground">Registered at</dt><dd className="font-semibold">{new Date(open.created_at).toLocaleString()}</dd></div>
              {fields.map((f) => { const v = (open.answers as Record<string, unknown>)[f.key]; return (
                <div key={f.key} className="border-b border-border pb-2"><dt className="text-xs font-bold uppercase text-muted-foreground">{f.label}</dt><dd className="break-words">{Array.isArray(v) ? v.join(", ") : String(v ?? "") || "—"}</dd></div>
              ); })}
            </dl>
          </>)}
        </SheetContent>
      </Sheet>
    </div>
  );
}
