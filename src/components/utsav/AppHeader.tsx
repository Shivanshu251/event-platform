import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { LayoutDashboard, LogOut, Plus, Shield } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser } from "@/hooks/use-auth";

export function useIsAdmin() {
  const { user } = useAuthUser();
  return useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.rpc("has_role", { _user_id: user!.id, _role: "admin" });
      return !!data;
    },
  });
}

export function AppHeader() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: isAdmin } = useIsAdmin();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="sm"><Link to="/dashboard"><LayoutDashboard /> <span className="hidden sm:inline">Dashboard</span></Link></Button>
          {isAdmin && <Button asChild variant="ghost" size="sm"><Link to="/admin"><Shield /> <span className="hidden sm:inline">Admin</span></Link></Button>}
          <Button asChild size="sm"><Link to="/dashboard/events/new"><Plus /> <span className="hidden sm:inline">New event</span></Link></Button>
          <Button variant="ghost" size="sm" onClick={signOut} aria-label="Log out"><LogOut /></Button>
        </nav>
      </div>
    </header>
  );
}
