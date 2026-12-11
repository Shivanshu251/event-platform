import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Eye, Loader2, Plus, Rocket, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { ImageUpload } from "./ImageUpload";
import { PageBuilder } from "./SectionEditor";
import { FormBuilder } from "./FormBuilder";
import { EventPageRenderer } from "./EventPageRenderer";
import { DynamicForm } from "./DynamicForm";
import {
  CATEGORIES, defaultFormFields, defaultPageConfig, formatDate, parseFormFields, parsePageConfig, slugify,
  type EventRow, type FormField, type PageConfig, type TicketRow,
} from "@/lib/event-types";

export const STEPS = ["Basic details", "Media", "Tickets & capacity", "Landing page", "Registration form", "Review & publish"];

interface Basics {
  name: string; description: string; category: string; date: string; start_time: string; end_time: string;
  mode: "online" | "offline"; venue: string; organizer_name: string; contact_email: string; contact_phone: string;
  banner_url: string | null; logo_url: string | null; images: string[]; video_url: string;
  max_registrations: string; reg_start: string; reg_end: string;
}
interface TicketDraft { id?: string; name: string; quantity: number; registered_count: number }

const basicsSchema = z.object({
  name: z.string().trim().min(3, "Name needs at least 3 characters").max(120),
  description: z.string().max(5000),
  contact_email: z.union([z.literal(""), z.string().trim().email("Enter a valid email")]),
  contact_phone: z.union([z.literal(""), z.string().regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone")]),
  video_url: z.union([z.literal(""), z.string().url("Enter a full link starting with https://")]),
});

const toLocal = (iso: string | null) => (iso ? new Date(iso).toISOString().slice(0, 16) : "");
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

function emptyBasics(): Basics {
  return { name: "", description: "", category: "Festival", date: "", start_time: "", end_time: "", mode: "offline", venue: "", organizer_name: "", contact_email: "", contact_phone: "", banner_url: null, logo_url: null, images: [], video_url: "", max_registrations: "", reg_start: "", reg_end: "" };
}

export function EventWizard({ event, tickets: initialTickets, userId, initialStep = 0 }: { event?: EventRow; tickets?: TicketRow[]; userId: string; initialStep?: number }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [step, setStep] = useState(initialStep);
  const [id, setId] = useState(event?.id);
  const [slug, setSlug] = useState(event?.slug ?? "");
  const [status, setStatus] = useState(event?.status ?? "draft");
  const [b, setB] = useState<Basics>(() => event ? {
    name: event.name, description: event.description ?? "", category: event.category ?? "Festival", date: event.date ?? "",
    start_time: event.start_time?.slice(0, 5) ?? "", end_time: event.end_time?.slice(0, 5) ?? "", mode: event.mode === "online" ? "online" : "offline",
    venue: event.venue ?? "", organizer_name: event.organizer_name ?? "", contact_email: event.contact_email ?? "", contact_phone: event.contact_phone ?? "",
    banner_url: event.banner_url, logo_url: event.logo_url, images: Array.isArray(event.images) ? (event.images as string[]) : [], video_url: event.video_url ?? "",
    max_registrations: event.max_registrations?.toString() ?? "", reg_start: toLocal(event.reg_start), reg_end: toLocal(event.reg_end),
  } : emptyBasics());
  const [tickets, setTickets] = useState<TicketDraft[]>(() => initialTickets?.length ? initialTickets.map((t) => ({ id: t.id, name: t.name, quantity: t.quantity, registered_count: t.registered_count })) : [{ name: "General", quantity: 100, registered_count: 0 }]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [config, setConfig] = useState<PageConfig>(() => event ? parsePageConfig(event.page_config) : defaultPageConfig());
  const [fields, setFields] = useState<FormField[]>(() => event ? parseFormFields(event.form_fields) : defaultFormFields());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [step]);
  const set = <K extends keyof Basics>(k: K, v: Basics[K]) => setB((p) => ({ ...p, [k]: v }));

  function validate(): boolean {
    const r = basicsSchema.safeParse(b);
    const e: Record<string, string> = {};
    if (!r.success) for (const i of r.error.issues) e[String(i.path[0])] = i.message;
    if (b.start_time && b.end_time && b.end_time <= b.start_time && !e["end_time"]) e["end_time"] = "End time must be after start time";
    if (b.reg_start && b.reg_end && b.reg_end <= b.reg_start) e["reg_end"] = "Registration end must be after start";
    if (b.max_registrations && (!/^\d+$/.test(b.max_registrations) || Number(b.max_registrations) < 1)) e["max_registrations"] = "Enter a whole number above 0";
    tickets.forEach((t, i) => { if (!t.name.trim()) e[`ticket_${i}`] = "Give this ticket a name"; else if (t.quantity < Math.max(1, t.registered_count)) e[`ticket_${i}`] = `Quantity must be at least ${Math.max(1, t.registered_count)}`; });
    const keys = new Set<string>();
    fields.forEach((f) => { if (!f.label.trim()) e["fields"] = "Every field needs a label"; if (keys.has(f.key)) e["fields"] = "Duplicate field"; keys.add(f.key); if (["select", "radio"].includes(f.type) && f.options.filter(Boolean).length < 1) e["fields"] = `"${f.label}" needs at least one option`; });
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error(Object.values(e)[0] ?? "Please fix the highlighted fields");
      const first = Object.keys(e)[0] ?? "";
      if (["name", "description", "contact_email", "contact_phone", "end_time"].includes(first)) setStep(0);
      else if (first === "video_url") setStep(1);
      else if (first.startsWith("ticket") || first.startsWith("reg") || first === "max_registrations") setStep(2);
      else if (first === "fields") setStep(4);
      return false;
    }
    return true;
  }

  async function save(newStatus?: string): Promise<boolean> {
    if (!validate()) return false;
    setSaving(true);
    try {
      const row = {
        name: b.name.trim(), description: b.description, category: b.category, date: b.date || null,
        start_time: b.start_time || null, end_time: b.end_time || null, mode: b.mode, venue: b.venue,
        organizer_name: b.organizer_name, contact_email: b.contact_email, contact_phone: b.contact_phone,
        banner_url: b.banner_url, logo_url: b.logo_url, images: b.images, video_url: b.video_url || null,
        max_registrations: b.max_registrations ? Number(b.max_registrations) : null,
        reg_start: fromLocal(b.reg_start), reg_end: fromLocal(b.reg_end),
        page_config: config as unknown as EventRow["page_config"], form_fields: fields as unknown as EventRow["form_fields"],
        ...(newStatus ? { status: newStatus } : {}),
      };
      let eventId = id;
      if (!eventId) {
        const base = slugify(b.name);
        let created: EventRow | null = null;
        for (let n = 0; n < 6 && !created; n++) {
          const s = n === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
          const { data, error } = await supabase.from("events").insert({ ...row, org_id: userId, slug: s }).select().single();
          if (error && error.code !== "23505") throw error;
          created = data;
        }
        if (!created) throw new Error("Could not create a unique link");
        eventId = created.id; setId(created.id); setSlug(created.slug);
      } else {
        const { error } = await supabase.from("events").update(row).eq("id", eventId);
        if (error) throw error;
      }
      for (const rid of removed) {
        const { error } = await supabase.from("ticket_categories").delete().eq("id", rid);
        if (error) throw error;
      }
      setRemoved([]);
      const next: TicketDraft[] = [];
      for (const [i, t] of tickets.entries()) {
        if (t.id) {
          const { error } = await supabase.from("ticket_categories").update({ name: t.name.trim(), quantity: t.quantity, sort_order: i }).eq("id", t.id);
          if (error) throw error;
          next.push(t);
        } else {
          const { data, error } = await supabase.from("ticket_categories").insert({ event_id: eventId, name: t.name.trim(), quantity: t.quantity, sort_order: i }).select().single();
          if (error) throw error;
          next.push({ ...t, id: data.id });
        }
      }
      setTickets(next);
      if (newStatus) setStatus(newStatus);
      await qc.invalidateQueries();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save. Please try again.");
      return false;
    } finally { setSaving(false); }
  }

  async function saveDraft() {
    if (await save()) toast.success("Saved ✨");
  }
  async function publish() {
    if (!b.date) { toast.error("Add an event date before publishing"); setStep(0); return; }
    if (!tickets.length) { toast.error("Add at least one ticket category"); setStep(2); return; }
    if (!fields.length) { toast.error("Add at least one form field"); setStep(4); return; }
    if (await save("published")) {
      toast.success("Your event is live! 🎉");
      if (id) navigate({ to: "/dashboard/events/$id", params: { id } });
    }
  }

  const previewEvent = { ...b, video_url: b.video_url || null, max_registrations: b.max_registrations ? Number(b.max_registrations) : null, registered_count: event?.registered_count ?? 0, date: b.date || null, start_time: b.start_time || null, end_time: b.end_time || null } as const;
  const previewTickets = tickets.map((t, i) => ({ id: t.id ?? `new-${i}`, name: t.name, quantity: t.quantity, registered_count: t.registered_count, event_id: "", sort_order: i, created_at: "" }));
  const err = (k: string) => errors[k] && <p className="text-sm font-semibold text-destructive">{errors[k]}</p>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link to="/dashboard" className="text-sm font-semibold text-muted-foreground hover:text-foreground">← Dashboard</Link>
          <h1 className="truncate text-2xl font-bold sm:text-3xl">{id ? `Edit: ${b.name || "event"}` : "Create a new event"}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setPreview((p) => !p)}><Eye /> {preview ? "Back to editor" : "Preview"}</Button>
          <Button variant="secondary" onClick={saveDraft} disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <Save />} Save{status === "draft" ? " as draft" : ""}</Button>
        </div>
      </div>
      <div className="mb-6">
        <div className="mb-2 flex justify-between text-sm font-semibold"><span>Step {step + 1} of {STEPS.length}: {STEPS[step]}</span><span className="text-muted-foreground">{Math.round(((step + 1) / STEPS.length) * 100)}%</span></div>
        <Progress value={((step + 1) / STEPS.length) * 100} />
        <div className="mt-3 hidden gap-2 md:flex">
          {STEPS.map((s, i) => (
            <button key={s} type="button" onClick={() => setStep(i)} className={`flex-1 rounded-xl px-2 py-2 text-xs font-bold ${i === step ? "bg-primary text-primary-foreground" : i < step ? "bg-mint" : "bg-muted"}`}>{i + 1}. {s}</button>
          ))}
        </div>
      </div>

      {preview ? (
        <div className="overflow-hidden rounded-3xl border border-border shadow-soft">
          <EventPageRenderer event={previewEvent} tickets={previewTickets} config={config}
            registration={<div className="rounded-3xl bg-card p-5 shadow-soft"><h2 className="mb-3 text-xl font-bold">Register</h2><DynamicForm fields={fields} values={{}} errors={{}} onChange={() => {}} disabled /><Button className="mt-4 w-full" disabled>Register now</Button></div>} />
        </div>
      ) : (
        <div className="rounded-3xl bg-card/60 p-4 sm:p-6">
          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="name">Event name *</Label><Input id="name" value={b.name} maxLength={120} onChange={(e) => set("name", e.target.value)} placeholder="TechFest 2027" />{err("name")}{b.name && !id && <p className="text-xs text-muted-foreground">Link: /event/{slugify(b.name)}</p>}{slug && <p className="text-xs text-muted-foreground">Link: /event/{slug}</p>}</div>
              <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="desc">Description</Label><Textarea id="desc" rows={5} value={b.description} onChange={(e) => set("description", e.target.value)} />{err("description")}</div>
              <div className="space-y-1.5"><Label>Category</Label><Select value={b.category} onValueChange={(v) => set("category", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label htmlFor="date">Date</Label><Input id="date" type="date" value={b.date} onChange={(e) => set("date", e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="st">Start time</Label><Input id="st" type="time" value={b.start_time} onChange={(e) => set("start_time", e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="et">End time</Label><Input id="et" type="time" value={b.end_time} onChange={(e) => set("end_time", e.target.value)} />{err("end_time")}</div>
              <div className="space-y-1.5"><Label>Mode</Label><Select value={b.mode} onValueChange={(v) => set("mode", v as "online" | "offline")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="offline">Offline (in person)</SelectItem><SelectItem value="online">Online</SelectItem></SelectContent></Select></div>
              <div className="space-y-1.5"><Label htmlFor="venue">{b.mode === "online" ? "Online link / platform" : "Venue / location"}</Label><Input id="venue" value={b.venue} onChange={(e) => set("venue", e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="org">Organizer name</Label><Input id="org" value={b.organizer_name} onChange={(e) => set("organizer_name", e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="ce">Contact email</Label><Input id="ce" type="email" value={b.contact_email} onChange={(e) => set("contact_email", e.target.value)} />{err("contact_email")}</div>
              <div className="space-y-1.5"><Label htmlFor="cp">Contact phone</Label><Input id="cp" type="tel" value={b.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} />{err("contact_phone")}</div>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-5">
              <ImageUpload label="Event banner" folder={userId} value={b.banner_url} onChange={(u) => set("banner_url", u)} />
              <div className="max-w-[200px]"><ImageUpload label="Event logo" aspect="aspect-square" folder={userId} value={b.logo_url} onChange={(u) => set("logo_url", u)} /></div>
              <div><p className="mb-1.5 text-sm font-semibold">Extra images</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {b.images.map((src, i) => <ImageUpload key={src} label="" aspect="aspect-square" folder={userId} value={src} onChange={() => set("images", b.images.filter((_, j) => j !== i))} />)}
                  {b.images.length < 8 && <ImageUpload key={b.images.length} label="" aspect="aspect-square" folder={userId} value={null} onChange={(u) => u && set("images", [...b.images, u])} />}
                </div>
              </div>
              <div className="space-y-1.5"><Label htmlFor="vid">Promotional video link</Label><Input id="vid" placeholder="https://youtube.com/…" value={b.video_url} onChange={(e) => set("video_url", e.target.value)} />{err("video_url")}</div>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-3">
                {tickets.map((t, i) => (
                  <div key={t.id ?? i} className="rounded-2xl bg-card p-4 shadow-soft">
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px_auto] sm:items-end">
                      <div className="space-y-1"><Label htmlFor={`tn-${i}`}>Ticket name</Label><Input id={`tn-${i}`} value={t.name} onChange={(e) => setTickets(tickets.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} /></div>
                      <div className="space-y-1"><Label htmlFor={`tq-${i}`}>Seats</Label><Input id={`tq-${i}`} type="number" min={1} value={t.quantity} onChange={(e) => setTickets(tickets.map((x, j) => j === i ? { ...x, quantity: Math.max(0, Math.floor(Number(e.target.value) || 0)) } : x))} /></div>
                      <Button type="button" variant="ghost" disabled={t.registered_count > 0} title={t.registered_count > 0 ? "Has registrations" : "Remove"} onClick={() => { if (t.id) setRemoved([...removed, t.id]); setTickets(tickets.filter((_, j) => j !== i)); }}><Trash2 /> Remove</Button>
                    </div>
                    {t.registered_count > 0 && <p className="mt-2 text-xs text-muted-foreground">{t.registered_count} already registered</p>}
                    {err(`ticket_${i}`)}
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={() => setTickets([...tickets, { name: ["Student Pass", "VIP", "Early Bird"][tickets.length % 3] ?? "Ticket", quantity: 50, registered_count: 0 }])}><Plus /> Add ticket category</Button>
              </div>
              <div className="grid gap-4 rounded-2xl bg-blue p-4 sm:grid-cols-3">
                <div className="space-y-1"><Label htmlFor="max">Overall max registrations</Label><Input id="max" type="number" placeholder="No limit" value={b.max_registrations} onChange={(e) => set("max_registrations", e.target.value)} />{err("max_registrations")}</div>
                <div className="space-y-1"><Label htmlFor="rs">Registration opens</Label><Input id="rs" type="datetime-local" value={b.reg_start} onChange={(e) => set("reg_start", e.target.value)} /></div>
                <div className="space-y-1"><Label htmlFor="re">Registration closes</Label><Input id="re" type="datetime-local" value={b.reg_end} onChange={(e) => set("reg_end", e.target.value)} />{err("reg_end")}</div>
              </div>
              <p className="text-sm text-muted-foreground">All tickets are free. Registration closes automatically when seats run out or the closing date passes.</p>
            </div>
          )}
          {step === 3 && <PageBuilder config={config} onChange={setConfig} folder={userId} />}
          {step === 4 && <div className="mx-auto max-w-3xl">{err("fields")}<FormBuilder fields={fields} onChange={setFields} /></div>}
          {step === 5 && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Review label="Event" value={b.name || "—"} tone="bg-pink" />
                <Review label="Date" value={formatDate(b.date || null)} tone="bg-yellow" />
                <Review label="Tickets" value={tickets.map((t) => `${t.name} (${t.quantity})`).join(", ") || "None"} tone="bg-blue" />
                <Review label="Form fields" value={fields.map((f) => f.label).join(", ") || "None"} tone="bg-mint" />
                <Review label="Template" value={config.template} tone="bg-lavender" />
                <Review label="Status" value={status} tone="bg-pink" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="lg" onClick={publish} disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <Rocket />} {status === "published" ? "Save & keep published" : "Publish event"}</Button>
                <Button size="lg" variant="outline" onClick={saveDraft} disabled={saving}><Save /> Save{status === "draft" ? " as draft" : ""}</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {!preview && (
        <div className="mt-6 flex justify-between">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft /> Back</Button>
          {step < STEPS.length - 1 && <Button onClick={() => { if (step === 0 && b.name.trim().length < 3) { setErrors({ name: "Name needs at least 3 characters" }); return; } setStep(step + 1); }}>Next <ArrowRight /></Button>}
          {step === STEPS.length - 1 && <span className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground"><Check className="size-4" /> Last step</span>}
        </div>
      )}
    </div>
  );
}

function Review({ label, value, tone }: { label: string; value: string; tone: string }) {
  return <div className={`${tone} rounded-2xl p-4`}><p className="text-xs font-bold uppercase text-muted-foreground">{label}</p><p className="mt-1 font-semibold capitalize-first">{value}</p></div>;
}
