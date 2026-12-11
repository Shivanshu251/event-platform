import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FIELD_PRESETS, FIELD_TYPE_LABELS, slugify, type FieldType, type FormField } from "@/lib/event-types";

function uniqueKey(base: string, fields: FormField[]) {
  let k = base.replace(/-/g, "_") || "field"; let n = 2;
  while (fields.some((f) => f.key === k)) k = `${base}_${n++}`;
  return k;
}

export function FormBuilder({ fields, onChange }: { fields: FormField[]; onChange: (f: FormField[]) => void }) {
  const update = (i: number, p: Partial<FormField>) => onChange(fields.map((f, j) => (j === i ? { ...f, ...p } : f)));
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= fields.length) return; const c = [...fields]; const a = c[i]!; c[i] = c[j]!; c[j] = a; onChange(c); };
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-mint p-4">
        <p className="mb-2 text-sm font-bold">Quick add</p>
        <div className="flex flex-wrap gap-2">
          {FIELD_PRESETS.map((p) => (
            <Button key={p.key} type="button" size="sm" variant="outline" className="bg-card" disabled={fields.some((f) => f.key === p.key)}
              onClick={() => onChange([...fields, { ...p, options: [...p.options], validation: { ...p.validation } }])}><Plus /> {p.label}</Button>
          ))}
        </div>
      </div>
      {fields.length === 0 && <p className="text-center text-sm text-muted-foreground">No fields yet — add at least an email field so you can reach participants.</p>}
      {fields.map((f, i) => (
        <div key={f.key} className="space-y-3 rounded-2xl bg-card p-4 shadow-soft">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
            <div className="space-y-1"><Label htmlFor={`l-${f.key}`}>Label</Label><Input id={`l-${f.key}`} value={f.label} maxLength={80} onChange={(e) => update(i, { label: e.target.value })} /></div>
            <div className="space-y-1"><Label>Type</Label>
              <Select value={f.type} onValueChange={(v) => update(i, { type: v as FieldType })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{(Object.keys(FIELD_TYPE_LABELS) as FieldType[]).map((t) => <SelectItem key={t} value={t}>{FIELD_TYPE_LABELS[t]}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          {(f.type === "select" || f.type === "radio" || f.type === "checkbox") && (
            <div className="space-y-2"><Label>Options</Label>
              {f.options.map((o, oi) => (
                <div key={oi} className="flex gap-2">
                  <Input value={o} onChange={(e) => update(i, { options: f.options.map((x, j) => j === oi ? e.target.value : x) })} />
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove option" onClick={() => update(i, { options: f.options.filter((_, j) => j !== oi) })}><Trash2 /></Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => update(i, { options: [...f.options, `Option ${f.options.length + 1}`] })}><Plus /> Add option</Button>
            </div>
          )}
          {(f.type === "number" || f.type === "text" || f.type === "textarea") && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>{f.type === "number" ? "Min value" : "Min length"}</Label><Input type="number" value={f.validation.min ?? ""} onChange={(e) => { const v = { ...f.validation }; if (e.target.value === "") delete v.min; else v.min = Number(e.target.value); update(i, { validation: v }); }} /></div>
              <div className="space-y-1"><Label>{f.type === "number" ? "Max value" : "Max length"}</Label><Input type="number" value={f.validation.max ?? ""} onChange={(e) => { const v = { ...f.validation }; if (e.target.value === "") delete v.max; else v.max = Number(e.target.value); update(i, { validation: v }); }} /></div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm font-semibold"><Switch checked={f.required} onCheckedChange={(c) => update(i, { required: c })} /> Required</label>
            <div className="flex">
              <Button type="button" variant="ghost" size="icon" aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp /></Button>
              <Button type="button" variant="ghost" size="icon" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown /></Button>
              <Button type="button" variant="ghost" size="icon" aria-label="Remove field" onClick={() => onChange(fields.filter((_, j) => j !== i))}><Trash2 /></Button>
            </div>
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => onChange([...fields, { key: uniqueKey(slugify(`question ${fields.length + 1}`), fields), label: "New question", type: "text", required: false, options: [], validation: {} }])}><Plus /> Add custom field</Button>
    </div>
  );
}
