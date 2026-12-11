import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ImageUpload } from "@/components/utsav/ImageUpload";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/utsav/AuthShell";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Sign up — UTSAV" }, { name: "description", content: "Create your organization account on UTSAV and start hosting events." }, { property: "og:title", content: "Sign up — UTSAV" }, { property: "og:description", content: "Start hosting events for free." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Signup,
});

const schema = z.object({
  org_name: z.string().trim().min(2, "Organization name is required").max(120),
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number"),
  password: z.string().min(8, "Use at least 8 characters").max(72),
  description: z.string().trim().max(1000, "Keep it under 1000 characters"),
});

function Signup() {
  const navigate = useNavigate();
  const [v, setV] = useState({ org_name: "", email: "", phone: "", password: "", description: "" });
  const [logo, setLogo] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = schema.safeParse(v);
    if (!r.success) { setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
    setErrors({}); setBusy(true);
    const { org_name, email, phone, password, description } = r.data;
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { org_name, phone, description, logo_url: logo ?? "" } } });
    setBusy(false);
    if (error) {
      if (/registered|exists/i.test(error.message)) setErrors({ email: "An account with this email already exists" });
      else if (/password/i.test(error.message)) setErrors({ password: error.message });
      else toast.error(error.message);
      return;
    }
    if (data.session) { toast.success("Welcome to UTSAV! 🎉"); navigate({ to: "/dashboard" }); }
    else toast.success("Check your email to confirm your account.");
  }
  const err = (k: string) => errors[k] && <p className="text-sm font-semibold text-destructive">{errors[k]}</p>;
  return (
    <AuthShell title="Create your organization" footer={<>Already have an account? <Link to="/login" className="font-bold text-primary">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-1.5"><Label htmlFor="org">Organization name</Label><Input id="org" value={v.org_name} onChange={set("org_name")} />{err("org_name")}</div>
        <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" value={v.email} onChange={set("email")} />{err("email")}</div>
        <div className="space-y-1.5"><Label htmlFor="phone">Phone</Label><Input id="phone" type="tel" value={v.phone} onChange={set("phone")} />{err("phone")}</div>
        <div className="space-y-1.5"><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete="new-password" value={v.password} onChange={set("password")} />{err("password")}</div>
        <div className="max-w-[140px]"><ImageUpload label="Logo (optional)" aspect="aspect-square" folder="signup" value={logo} onChange={setLogo} /></div>
        <div className="space-y-1.5"><Label htmlFor="desc">About your organization</Label><Textarea id="desc" value={v.description} onChange={set("description")} />{err("description")}</div>
        <Button type="submit" className="w-full" size="lg" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Create account</Button>
      </form>
    </AuthShell>
  );
}
