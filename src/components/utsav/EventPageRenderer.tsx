import type { CSSProperties, ReactNode } from "react";
import { CalendarDays, Clock, ExternalLink, Globe, Mail, MapPin, Phone, Sparkles, User } from "lucide-react";
import { formatDate, formatTime, seatsLeft, type EventRow, type PageConfig, type Section, type TicketRow } from "@/lib/event-types";

type Ev = Pick<EventRow, "name" | "description" | "date" | "start_time" | "end_time" | "mode" | "venue" | "organizer_name" | "contact_email" | "contact_phone" | "banner_url" | "logo_url" | "max_registrations" | "registered_count" | "images" | "video_url">;

const TONES = ["bg-pink", "bg-yellow", "bg-blue", "bg-mint", "bg-lavender"];

/** The single renderer used by both the organiser preview and the public event page. */
export function EventPageRenderer({ event, tickets, config, registration }: { event: Ev; tickets: TicketRow[]; config: PageConfig; registration?: ReactNode }) {
  const confetti = config.template === "confetti";
  const style = { "--ev-primary": config.theme.primary, backgroundColor: config.theme.background, fontFamily: `"${config.theme.font}", sans-serif` } as CSSProperties;
  const images = Array.isArray(event.images) ? (event.images as string[]) : [];
  const sections = config.sections.filter((s) => s.enabled);
  return (
    <div style={style} className="min-h-screen text-foreground">
      {/* Hero */}
      <header className={`relative overflow-hidden ${confetti ? "bg-hero" : ""}`}>
        {confetti && <ConfettiDots />}
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-8 sm:pt-12">
          {event.banner_url && (
            <img src={event.banner_url} alt="" fetchPriority="high" className={`mb-8 aspect-[3/1] w-full object-cover shadow-soft ${confetti ? "rounded-3xl" : "rounded-lg"}`} />
          )}
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
            {event.logo_url && <img src={event.logo_url} alt="" className="size-20 shrink-0 rounded-2xl bg-card object-cover shadow-soft" />}
            <div className="min-w-0">
              <h1 className="text-3xl font-bold leading-tight sm:text-5xl" style={{ fontFamily: `"${config.theme.font}", sans-serif` }}>{event.name}</h1>
              {config.headline && <p className="mt-3 text-lg sm:text-xl" style={{ color: "var(--ev-primary)" }}>{config.headline}</p>}
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            <Chip icon={<CalendarDays className="size-4" />}>{formatDate(event.date)}</Chip>
            {event.start_time && <Chip icon={<Clock className="size-4" />}>{formatTime(event.start_time)}{event.end_time ? ` – ${formatTime(event.end_time)}` : ""}</Chip>}
            <Chip icon={event.mode === "online" ? <Globe className="size-4" /> : <MapPin className="size-4" />}>{event.mode === "online" ? "Online" : event.venue || "Venue TBA"}</Chip>
            {event.organizer_name && <Chip icon={<User className="size-4" />}>By {event.organizer_name}</Chip>}
          </div>
          {config.highlights.filter(Boolean).length > 0 && (
            <ul className="mt-6 grid gap-2 sm:grid-cols-3">
              {config.highlights.filter(Boolean).map((h, i) => (
                <li key={i} className={`${confetti ? TONES[i % 5] : "bg-card border border-border"} flex items-center gap-2 rounded-2xl px-4 py-3 font-semibold`}>
                  <Sparkles className="size-4 shrink-0" style={{ color: "var(--ev-primary)" }} />{h}
                </li>
              ))}
            </ul>
          )}
          <a href="#register" className="mt-8 inline-flex rounded-full px-6 py-3 font-bold text-primary-foreground shadow-soft" style={{ backgroundColor: "var(--ev-primary)" }}>Register for free</a>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-8">
          {sections.map((s, i) => <SectionView key={s.id} section={s} event={event} tone={confetti ? TONES[i % 5]! : ""} />)}
          {images.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((src, i) => <img key={i} src={src} alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />)}
            </div>
          )}
          {event.video_url && (
            <a href={event.video_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-semibold underline" style={{ color: "var(--ev-primary)" }}>
              Watch the promo video <ExternalLink className="size-4" />
            </a>
          )}
        </div>
        <aside id="register" className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-3xl bg-card p-5 shadow-soft">
            <h2 className="text-xl font-bold">Tickets</h2>
            <ul className="mt-3 space-y-2">
              {tickets.map((t, i) => {
                const left = seatsLeft(event, t);
                return (
                  <li key={t.id} className={`${TONES[i % 5]} flex items-center justify-between rounded-xl px-4 py-3`}>
                    <span className="font-semibold">{t.name} <span className="text-xs font-bold">· Free</span></span>
                    <span className="text-sm font-bold">{left > 0 ? `${left} left` : "Sold out"}</span>
                  </li>
                );
              })}
              {tickets.length === 0 && <li className="text-sm text-muted-foreground">No tickets yet.</li>}
            </ul>
          </div>
          {registration}
        </aside>
      </main>
      <footer className="border-t border-border py-6 text-center text-sm text-muted-foreground">Powered by <span className="font-heading font-bold">UTSAV</span> ✨</footer>
    </div>
  );
}

function Chip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-3 py-1.5 font-semibold shadow-soft">{icon}{children}</span>;
}

function ConfettiDots() {
  const dots = [["8%", "12%", "bg-primary"], ["85%", "18%", "bg-secondary"], ["70%", "70%", "bg-yellow"], ["20%", "80%", "bg-mint"], ["50%", "8%", "bg-lavender"], ["93%", "55%", "bg-pink"]] as const;
  return <div aria-hidden className="pointer-events-none absolute inset-0">{dots.map(([l, t, c], i) => <span key={i} className={`absolute size-3 rounded-full opacity-60 ${c}`} style={{ left: l, top: t }} />)}</div>;
}

function SectionView({ section, event, tone }: { section: Section; event: Ev; tone: string }) {
  const c = section.content;
  const box = `${tone || "bg-card border border-border"} rounded-3xl p-6`;
  const title = <h2 className="mb-4 text-2xl font-bold">{section.title}</h2>;
  switch (section.type) {
    case "about":
      return <section className={box}>{title}<p className="whitespace-pre-line leading-relaxed">{c.text || event.description || "More details coming soon."}</p></section>;
    case "schedule":
      return (
        <section className={box}>{title}
          <ol className="space-y-2">{(c.items ?? []).map((it, i) => (
            <li key={i} className="grid grid-cols-[90px_minmax(0,1fr)] gap-3 rounded-xl bg-card/70 px-4 py-3"><span className="font-bold" style={{ color: "var(--ev-primary)" }}>{it.time}</span><span>{it.title}</span></li>
          ))}</ol>
        </section>
      );
    case "speakers":
      return (
        <section className={box}>{title}
          <div className="grid gap-4 sm:grid-cols-2">{(c.speakers ?? []).map((sp, i) => (
            <div key={i} className="flex gap-3 rounded-2xl bg-card/70 p-4">
              {sp.photo ? <img src={sp.photo} alt={sp.name} loading="lazy" className="size-16 shrink-0 rounded-full object-cover" /> : <div className="grid size-16 shrink-0 place-items-center rounded-full bg-lavender text-2xl">🎤</div>}
              <div className="min-w-0"><p className="font-bold">{sp.name}</p><p className="text-sm font-semibold" style={{ color: "var(--ev-primary)" }}>{sp.role}</p><p className="mt-1 text-sm text-muted-foreground">{sp.bio}</p></div>
            </div>
          ))}</div>
        </section>
      );
    case "sponsors":
      return (
        <section className={box}>{title}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{(c.sponsors ?? []).map((sp, i) => (
            <a key={i} href={sp.link || undefined} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-2 rounded-2xl bg-card/70 p-4 text-center">
              {sp.logo ? <img src={sp.logo} alt={sp.name} loading="lazy" className="h-12 object-contain" /> : <span className="text-3xl">🤝</span>}
              <span className="text-sm font-semibold">{sp.name}</span>
            </a>
          ))}</div>
        </section>
      );
    case "venue":
      return (
        <section className={box}>{title}
          <p className="flex items-start gap-2"><MapPin className="mt-1 size-4 shrink-0" />{c.address || event.venue || (event.mode === "online" ? "This is an online event." : "Venue TBA")}</p>
          {c.mapLink && <a href={c.mapLink} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 font-semibold underline" style={{ color: "var(--ev-primary)" }}>Open in maps <ExternalLink className="size-4" /></a>}
        </section>
      );
    case "faqs":
      return (
        <section className={box}>{title}
          <div className="space-y-2">{(c.faqs ?? []).map((f, i) => (
            <details key={i} className="rounded-xl bg-card/70 px-4 py-3"><summary className="cursor-pointer font-semibold">{f.q}</summary><p className="mt-2 text-muted-foreground">{f.a}</p></details>
          ))}</div>
        </section>
      );
    case "contact":
      return (
        <section className={box}>{title}
          <div className="space-y-2">
            {event.organizer_name && <p className="flex items-center gap-2"><User className="size-4" />{event.organizer_name}</p>}
            {event.contact_email && <a href={`mailto:${event.contact_email}`} className="flex items-center gap-2 underline"><Mail className="size-4" />{event.contact_email}</a>}
            {event.contact_phone && <a href={`tel:${event.contact_phone}`} className="flex items-center gap-2 underline"><Phone className="size-4" />{event.contact_phone}</a>}
            {c.text && <p className="text-muted-foreground">{c.text}</p>}
          </div>
        </section>
      );
  }
}
