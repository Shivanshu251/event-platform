import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useEventWithTickets(id: string) {
  return useQuery({
    queryKey: ["event", id],
    queryFn: async () => {
      const { data: event, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!event) return null;
      const { data: tickets } = await supabase.from("ticket_categories").select("*").eq("event_id", id).order("sort_order");
      return { event, tickets: tickets ?? [] };
    },
  });
}

