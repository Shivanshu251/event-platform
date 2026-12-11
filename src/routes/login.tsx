import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/utsav/AuthShell";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Login — UTSAV" }, { name: "description", content: "Log in to your UTSAV organization dashboard." }, { property: "og:title", content: "Login — UTSAV" }, { property: "og:description", content: "Log in to manage your events." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Login,
});

const schema = z.object({ email: z.string().trim().email("Enter a valid email"), password: z.string().min(1, "Enter your password") });

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = schema.safeParse({ email, password });
    if (!r.success) { setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
    setErrors({}); setBusy(true);
    const { data, error } = await supabase.auth.signInWithPassword(r.data);
    if (error) { setBusy(false); toast.error(error.message === "Invalid login credentials" ? "Wrong email or password" : error.message); return; }
    const { data: org } = await supabase.from("organizations").select("is_active").eq("id", data.user.id).maybeSingle();
    if (org && !org.is_active) { await supabase.auth.signOut(); setBusy(false); toast.error("This organization has been deactivated. Contact the platform admin."); return; }
    toast.success("Welcome back! 👋");
    navigate({ to: "/dashboard" });
  }
  return (
    <AuthShell title="Welcome back" footer={<>New here? <Link to="/signup" className="font-bold text-primary">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />{errors["email"] && <p className="text-sm font-semibold text-destructive">{errors["email"]}</p>}</div>
        <div className="space-y-1.5"><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />{errors["password"] && <p className="text-sm font-semibold text-destructive">{errors["password"]}</p>}</div>
        <Button type="submit" className="w-full" size="lg" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Log in</Button>
      </form>
    </AuthShell>
  );
}

