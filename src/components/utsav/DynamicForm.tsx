import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { FormField } from "@/lib/event-types";
import type { Answers } from "@/lib/form-validation";

export function DynamicForm({ fields, values, errors, onChange, disabled }: {
  fields: FormField[]; values: Answers; errors: Record<string, string>; onChange: (v: Answers) => void; disabled?: boolean;
}) {
  const set = (k: string, v: string | string[]) => onChange({ ...values, [k]: v });
  return (
    <div className="space-y-4">
      {fields.map((f) => {
        const id = `f-${f.key}`;
        const val = values[f.key];
        const str = typeof val === "string" ? val : "";
        const arr = Array.isArray(val) ? val : [];
        const err = errors[f.key];
        return (
          <div key={f.key} className="space-y-1.5">
            <Label htmlFor={id}>{f.label}{f.required && <span className="text-primary"> *</span>}</Label>
            {f.type === "textarea" ? (
              <Textarea id={id} value={str} disabled={!!disabled} onChange={(e) => set(f.key, e.target.value)} aria-invalid={!!err} />
            ) : f.type === "select" ? (
              <Select value={str} onValueChange={(v) => set(f.key, v)} disabled={!!disabled}>
                <SelectTrigger id={id} aria-invalid={!!err}><SelectValue placeholder="Choose…" /></SelectTrigger>
                <SelectContent>{f.options.filter(Boolean).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
              </Select>
            ) : f.type === "radio" ? (
              <RadioGroup value={str} onValueChange={(v) => set(f.key, v)} disabled={!!disabled} className="flex flex-wrap gap-4">
                {f.options.filter(Boolean).map((o) => (
                  <label key={o} className="flex items-center gap-2 text-sm"><RadioGroupItem value={o} />{o}</label>
                ))}
              </RadioGroup>
            ) : f.type === "checkbox" ? (
              <div className="flex flex-wrap gap-4">
                {(f.options.filter(Boolean).length ? f.options.filter(Boolean) : ["Yes"]).map((o) => (
                  <label key={o} className="flex items-center gap-2 text-sm">
                    <Checkbox disabled={!!disabled} checked={arr.includes(o)} onCheckedChange={(c) => set(f.key, c ? [...arr, o] : arr.filter((x) => x !== o))} />{o}
                  </label>
                ))}
              </div>
            ) : (
              <Input id={id} disabled={!!disabled} value={str} aria-invalid={!!err}
                type={f.type === "email" ? "email" : f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "phone" ? "tel" : "text"}
                onChange={(e) => set(f.key, e.target.value)} />
            )}
            {err && <p className="text-sm font-semibold text-destructive">{err}</p>}
          </div>
        );
      })}
    </div>
  );
}
