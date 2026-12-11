import { useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Palette, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ImageUpload } from "./ImageUpload";
import { BACKGROUND_COLORS, FONTS, PRIMARY_COLORS, SECTION_LABELS, newSection, type PageConfig, type Section, type SectionContent, type SectionType } from "@/lib/event-types";

function move<T>(arr: T[], i: number, d: number) {
  const j = i + d; if (j < 0 || j >= arr.length) return arr;
  const c = [...arr]; const a = c[i]!; c[i] = c[j]!; c[j] = a; return c;
}

export function PageBuilder({ config, onChange, folder }: { config: PageConfig; onChange: (c: PageConfig) => void; folder: string }) {
  const [sel, setSel] = useState<string>("general");
  const setSections = (sections: Section[]) => onChange({ ...config, sections });
  const current = config.sections.find((s) => s.id === sel);
  return (
    <div className="grid gap-6 md:grid-cols-[260px_minmax(0,1fr)]">
      <div className="space-y-2">
        <button type="button" onClick={() => setSel("general")} className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left font-semibold ${sel === "general" ? "bg-lavender" : "bg-card hover:bg-muted"}`}>
          <Palette className="size-4" /> Template, theme & headline
        </button>
        {config.sections.map((s, i) => (
          <div key={s.id} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 rounded-xl px-2 py-1.5 ${sel === s.id ? "bg-pink" : "bg-card"} ${s.enabled ? "" : "opacity-60"}`}>
            <button type="button" onClick={() => setSel(s.id)} className="truncate px-1 text-left text-sm font-semibold">{s.title}</button>
            <div className="flex shrink-0">
              <Button type="button" variant="ghost" size="icon" className="size-7" aria-label="Move up" onClick={() => setSections(move(config.sections, i, -1))}><ArrowUp /></Button>
              <Button type="button" variant="ghost" size="icon" className="size-7" aria-label="Move down" onClick={() => setSections(move(config.sections, i, 1))}><ArrowDown /></Button>
              <Button type="button" variant="ghost" size="icon" className="size-7" aria-label={s.enabled ? "Hide section" : "Show section"} onClick={() => setSections(config.sections.map((x) => x.id === s.id ? { ...x, enabled: !x.enabled } : x))}>{s.enabled ? <Eye /> : <EyeOff />}</Button>
              <Button type="button" variant="ghost" size="icon" className="size-7" aria-label="Remove section" onClick={() => { setSections(config.sections.filter((x) => x.id !== s.id)); setSel("general"); }}><Trash2 /></Button>
            </div>
          </div>
        ))}
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button type="button" variant="outline" className="w-full"><Plus /> Add section</Button></DropdownMenuTrigger>
          <DropdownMenuContent>
            {(Object.keys(SECTION_LABELS) as SectionType[]).map((t) => (
              <DropdownMenuItem key={t} onSelect={() => { const s = newSection(t); setSections([...config.sections, s]); setSel(s.id); }}>{SECTION_LABELS[t]}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="rounded-2xl bg-card p-5 shadow-soft">
        {current ? (
          <SectionForm key={current.id} section={current} folder={folder} onChange={(s) => setSections(config.sections.map((x) => x.id === s.id ? s : x))} />
        ) : (
          <GeneralForm config={config} onChange={onChange} />
        )}
      </div>
    </div>
  );
}

function Swatches({ colors, value, onPick, label }: { colors: string[]; value: string; onPick: (c: string) => void; label: string }) {
  return (
    <div><Label>{label}</Label>
      <div className="mt-2 flex flex-wrap gap-2">
        {colors.map((c) => (
          <button key={c} type="button" aria-label={`${label} ${c}`} onClick={() => onPick(c)} style={{ backgroundColor: c }}
            className={`size-9 rounded-full border-2 ${value === c ? "border-foreground" : "border-border"}`} />
        ))}
      </div>
    </div>
  );
}

function GeneralForm({ config, onChange }: { config: PageConfig; onChange: (c: PageConfig) => void }) {
  const theme = (p: Partial<PageConfig["theme"]>) => onChange({ ...config, theme: { ...config.theme, ...p } });
  return (
    <div className="space-y-5">
      <div><Label>Template</Label>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {(["confetti", "minimal"] as const).map((t) => (
            <button key={t} type="button" onClick={() => onChange({ ...config, template: t })} className={`rounded-2xl border-2 p-4 text-left ${config.template === t ? "border-primary" : "border-border"} ${t === "confetti" ? "bg-hero" : "bg-card"}`}>
              <p className="font-heading font-bold capitalize">{t}</p>
              <p className="text-xs text-muted-foreground">{t === "confetti" ? "Colourful & playful" : "Clean & simple"}</p>
            </button>
          ))}
        </div>
      </div>
      <Swatches label="Primary colour" colors={PRIMARY_COLORS} value={config.theme.primary} onPick={(c) => theme({ primary: c })} />
      <Swatches label="Background colour" colors={BACKGROUND_COLORS} value={config.theme.background} onPick={(c) => theme({ background: c })} />
      <div><Label>Font</Label>
        <div className="mt-2 flex flex-wrap gap-2">{FONTS.map((f) => (
          <button key={f} type="button" onClick={() => theme({ font: f })} style={{ fontFamily: `"${f}"` }} className={`rounded-xl border-2 px-3 py-1.5 ${config.theme.font === f ? "border-primary bg-pink" : "border-border"}`}>{f}</button>
        ))}</div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="headline">Headline</Label><Input id="headline" maxLength={140} value={config.headline} placeholder="e.g. Three days of music, tech and fun" onChange={(e) => onChange({ ...config, headline: e.target.value })} /></div>
      <div className="space-y-2"><Label>Highlights</Label>
        {config.highlights.map((h, i) => (
          <div key={i} className="flex gap-2">
            <Input value={h} maxLength={80} onChange={(e) => onChange({ ...config, highlights: config.highlights.map((x, j) => j === i ? e.target.value : x) })} />
            <Button type="button" variant="ghost" size="icon" aria-label="Remove highlight" onClick={() => onChange({ ...config, highlights: config.highlights.filter((_, j) => j !== i) })}><Trash2 /></Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => onChange({ ...config, highlights: [...config.highlights, ""] })}><Plus /> Add highlight</Button>
      </div>
    </div>
  );
}

function ListEditor<T>({ items, onChange, blank, render, addLabel }: { items: T[]; onChange: (v: T[]) => void; blank: T; render: (it: T, set: (p: Partial<T>) => void) => React.ReactNode; addLabel: string }) {
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="space-y-2 rounded-xl border border-border p-3">
          {render(it, (p) => onChange(items.map((x, j) => j === i ? { ...x, ...p } : x)))}
          <div className="flex gap-1">
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(move(items, i, -1))}><ArrowUp /></Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(move(items, i, 1))}><ArrowDown /></Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 /> Remove</Button>
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, blank])}><Plus /> {addLabel}</Button>
    </div>
  );
}

function SectionForm({ section, onChange, folder }: { section: Section; onChange: (s: Section) => void; folder: string }) {
  const c = section.content;
  const setC = (p: Partial<SectionContent>) => onChange({ ...section, content: { ...c, ...p } });
  return (
    <div className="space-y-4">
      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{SECTION_LABELS[section.type]}</p>
      <div className="space-y-1.5"><Label htmlFor="sec-title">Section title</Label><Input id="sec-title" value={section.title} maxLength={80} onChange={(e) => onChange({ ...section, title: e.target.value })} /></div>
      {(section.type === "about" || section.type === "contact") && (
        <div className="space-y-1.5"><Label htmlFor="sec-text">{section.type === "about" ? "Text (leave empty to use the event description)" : "Extra note"}</Label><Textarea id="sec-text" rows={6} value={c.text ?? ""} onChange={(e) => setC({ text: e.target.value })} /></div>
      )}
      {section.type === "schedule" && (
        <ListEditor items={c.items ?? []} onChange={(items) => setC({ items })} blank={{ time: "", title: "" }} addLabel="Add row"
          render={(it, set) => <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2"><Input placeholder="10:00 AM" value={it.time} onChange={(e) => set({ time: e.target.value })} /><Input placeholder="What's happening" value={it.title} onChange={(e) => set({ title: e.target.value })} /></div>} />
      )}
      {section.type === "speakers" && (
        <ListEditor items={c.speakers ?? []} onChange={(speakers) => setC({ speakers })} blank={{ photo: "", name: "", role: "", bio: "" }} addLabel="Add speaker"
          render={(it, set) => (<div className="grid gap-2 sm:grid-cols-[120px_minmax(0,1fr)]">
            <ImageUpload label="Photo" aspect="aspect-square" folder={folder} value={it.photo || null} onChange={(u) => set({ photo: u ?? "" })} />
            <div className="space-y-2"><Input placeholder="Name" value={it.name} onChange={(e) => set({ name: e.target.value })} /><Input placeholder="Role" value={it.role} onChange={(e) => set({ role: e.target.value })} /><Textarea placeholder="Short bio" value={it.bio} onChange={(e) => set({ bio: e.target.value })} /></div>
          </div>)} />
      )}
      {section.type === "sponsors" && (
        <ListEditor items={c.sponsors ?? []} onChange={(sponsors) => setC({ sponsors })} blank={{ logo: "", name: "", link: "" }} addLabel="Add sponsor"
          render={(it, set) => (<div className="grid gap-2 sm:grid-cols-[120px_minmax(0,1fr)]">
            <ImageUpload label="Logo" aspect="aspect-square" folder={folder} value={it.logo || null} onChange={(u) => set({ logo: u ?? "" })} />
            <div className="space-y-2"><Input placeholder="Name" value={it.name} onChange={(e) => set({ name: e.target.value })} /><Input placeholder="https://…" value={it.link} onChange={(e) => set({ link: e.target.value })} /></div>
          </div>)} />
      )}
      {section.type === "venue" && (<>
        <div className="space-y-1.5"><Label htmlFor="addr">Address</Label><Textarea id="addr" value={c.address ?? ""} onChange={(e) => setC({ address: e.target.value })} /></div>
        <div className="space-y-1.5"><Label htmlFor="map">Map link</Label><Input id="map" placeholder="https://maps.google.com/…" value={c.mapLink ?? ""} onChange={(e) => setC({ mapLink: e.target.value })} /></div>
      </>)}
      {section.type === "faqs" && (
        <ListEditor items={c.faqs ?? []} onChange={(faqs) => setC({ faqs })} blank={{ q: "", a: "" }} addLabel="Add question"
          render={(it, set) => <div className="space-y-2"><Input placeholder="Question" value={it.q} onChange={(e) => set({ q: e.target.value })} /><Textarea placeholder="Answer" value={it.a} onChange={(e) => set({ a: e.target.value })} /></div>} />
      )}
    </div>
  );
}
