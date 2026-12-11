import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Sends a confirmation email for a registration if RESEND_API_KEY is configured; otherwise skips. */
export const sendRegistrationEmail = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ code: z.string().regex(/^UTS-[A-Z0-9]{5}$/) }).parse(d))
  .handler(async ({ data }) => {
    const key = process.env["RESEND_API_KEY"];
    if (!key) return { sent: false, reason: "not_configured" as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: reg } = await supabaseAdmin
      .from("registrations")
      .select("registration_code,email,created_at,events(name,date,venue,mode),ticket_categories(name)")
      .eq("registration_code", data.code)
      .maybeSingle();
    // Only send once, shortly after the registration was created, to the address it was made with.
    if (!reg?.email || Date.now() - new Date(reg.created_at).getTime() > 10 * 60 * 1000) return { sent: false, reason: "skipped" as const };
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
    const ev = reg.events;
    const html = `<div style="font-family:sans-serif;background:#FFFDF9;padding:24px;color:#3B2F4A">
      <h1 style="color:#D6457A">You're in! 🎉</h1>
      <p>Your registration for <b>${esc(ev?.name ?? "the event")}</b> is confirmed.</p>
      <p style="font-size:22px;background:#FDE2E4;padding:12px 16px;border-radius:12px;display:inline-block"><b>${esc(reg.registration_code)}</b></p>
      <p>Ticket: ${esc(reg.ticket_categories?.name ?? "")}<br/>Date: ${esc(ev?.date ?? "TBA")}<br/>${ev?.mode === "online" ? "Online" : esc(ev?.venue ?? "")}</p>
      <p style="color:#888">Sent with UTSAV — Let's make some unforgettable memories</p></div>`;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env["RESEND_FROM"] ?? "UTSAV <onboarding@resend.dev>", to: [reg.email], subject: `You're registered: ${ev?.name ?? "event"}`, html }),
    });
    if (!res.ok) { console.error("Resend failed", res.status, await res.text()); return { sent: false, reason: "failed" as const }; }
    return { sent: true, reason: "ok" as const };
  });
