import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { uploadImage } from "@/lib/upload";

export function ImageUpload({ value, onChange, folder, label, aspect = "aspect-[3/1]" }: {
  value: string | null; onChange: (url: string | null) => void; folder: string; label: string; aspect?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try { onChange(await uploadImage(file, folder)); toast.success("Image uploaded"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); }
    finally { setBusy(false); if (ref.current) ref.current.value = ""; }
  }
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <div className={`relative ${aspect} overflow-hidden rounded-2xl border-2 border-dashed border-border bg-muted`}>
        {value ? (
          <>
            <img src={value} alt={label} className="size-full object-cover" />
            <button type="button" aria-label="Remove image" onClick={() => onChange(null)} className="absolute right-2 top-2 rounded-full bg-card p-1.5 shadow-soft"><X className="size-4" /></button>
          </>
        ) : (
          <button type="button" onClick={() => ref.current?.click()} className="flex size-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground hover:bg-accent/50">
            {busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
            {busy ? "Uploading…" : "Click to upload"}
          </button>
        )}
      </div>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
