import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Download, Loader2, MapPin, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DynamicForm } from "./DynamicForm";
import { supabase } from "@/integrations/supabase/client";
import { validateAnswers, type Answers } from "@/lib/form-validation";
import { formatDate, formatTime, friendlyRegError, registrationState, seatsLeft, type EventRow, type FormField, type TicketRow } from "@/lib/event-types";
import { sendRegistrationEmail } from "@/lib/email.functions";
import { downloadTicket } from "@/lib/ticket-image";

interface Success { registration_code: string; ticket_name: string; email: string | null }

export function RegistrationPanel({ event, tickets, fields, preview, onRegistered }: { event: EventRow; tickets: TicketRow[]; fields: FormField[]; preview?: boolean; onRegistered?: () => void }) {
  const [ticketId, setTicketId] = useState<string>("");
  const [values, setValues] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Success | null>(null);
  const sendEmail = useServerFn(sendRegistrationEmail);
  const state = registrationState(event, tickets);
  const place = event.mode === "online" ? "Online" : event.venue || "Venue TBA";

  useEffect(() => {
    if (!done) return;
    import("canvas-confetti").then(({ default: confetti }) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      confetti({ particleCount: 140, spread: 90, origin: { y: 0.4 }, colors: ["#FDE2E4", "#FFF4CC", "#DCEBFF", "#E0F5EC", "#EADCF8", "#D6457A"] });
    });
  }, [done]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (preview) { toast.info("This is a preview — registrations are disabled here."); return; }
    const errs = validateAnswers(fields, values);
    if (!ticketId) errs["__ticket"] = "Choose a ticket";
    setErrors(errs);
    if (Object.keys(errs).length) { toast.error("Please fix the highlighted fields"); return; }
    setBusy(true);
    const { data, error } = await supabase.rpc("register_for_event", { p_event_id: event.id, p_ticket_id: ticketId, p_answers: values });
    setBusy(false);
    if (error) { toast.error(friendlyRegError(error.message)); onRegistered?.(); return; }
    const s = data as unknown as Success;
    setDone(s);
    onRegistered?.();
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (s.email) sendEmail({ data: { code: s.registration_code } }).catch(() => {});
  }

  if (done) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-foreground/20 p-4 backdrop-blur-sm">
        <div className="w-full max-w-md rounded-3xl bg-hero p-1 shadow-soft">
          <div className="rounded-[1.3rem] bg-card p-6 text-center">
            <PartyPopper className="mx-auto size-12 text-primary" />
            <h2 className="mt-2 text-3xl font-bold">You're in! 🎉</h2>
            <p className="mt-1 text-muted-foreground">See you at <b>{event.name}</b></p>
            <p className="mt-5 text-xs font-bold uppercase text-muted-foreground">Registration ID</p>
            <p className="font-heading text-3xl font-bold tracking-wider text-primary" data-testid="reg-code">{done.registration_code}</p>
            <div className="mt-5 space-y-2 rounded-2xl bg-mint p-4 text-left text-sm">
              <p className="font-semibold">🎟️ {done.ticket_name}</p>
              <p className="flex items-center gap-2"><CalendarDays className="size-4" />{formatDate(event.date)} {formatTime(event.start_time)}</p>
              <p className="flex items-center gap-2"><MapPin className="size-4" />{place}</p>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Save your registration ID — you'll need it at the venue.</p>
            <div className="mt-5 flex flex-col gap-2">
              <Button onClick={() => downloadTicket({ code: done.registration_code, eventName: event.name, ticket: done.ticket_name, date: `${formatDate(event.date)} ${formatTime(event.start_time)}`, place })}><Download /> Download ticket</Button>
              <Button variant="outline" onClick={() => { setDone(null); setValues({}); setTicketId(""); }}>Done</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (state !== "open") {
    const msg = state === "sold_out" ? ["Sold out", "All seats have been taken. 💔"] : state === "not_open" ? ["Opening soon", `Registrations open ${event.reg_start ? new Date(event.reg_start).toLocaleString() : "soon"}.`] : ["Registrations closed", "This event is no longer accepting registrations."];
    return (
      <div className="rounded-3xl bg-yellow p-6 text-center shadow-soft">
        <p className="text-4xl">{state === "sold_out" ? "🎟️" : state === "not_open" ? "⏳" : "🔒"}</p>
        <h2 className="mt-2 text-xl font-bold">{msg[0]}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{msg[1]}</p>
        {preview && <p className="mt-3 text-xs font-semibold">Visitors will see this message until you publish and open registrations.</p>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-3xl bg-card p-5 shadow-soft">
      <h2 className="text-xl font-bold">Register</h2>
      <p className="mb-4 text-sm text-muted-foreground">It's free! Pick a ticket and fill in your details.</p>
      <div className="mb-4 space-y-2" role="radiogroup" aria-label="Ticket category">
        {tickets.map((t) => {
          const left = seatsLeft(event, t);
          return (
            <button key={t.id} type="button" role="radio" aria-checked={ticketId === t.id} disabled={left <= 0} onClick={() => setTicketId(t.id)}
              className={`flex w-full items-center justify-between rounded-xl border-2 px-4 py-3 text-left disabled:opacity-50 ${ticketId === t.id ? "border-primary bg-pink" : "border-border"}`}>
              <span className="font-semibold">{t.name}</span><span className="text-sm">{left > 0 ? `${left} left` : "Sold out"}</span>
            </button>
          );
        })}
        {errors["__ticket"] && <p className="text-sm font-semibold text-destructive">{errors["__ticket"]}</p>}
      </div>
      <DynamicForm fields={fields} values={values} errors={errors} onChange={setValues} />
      <Button type="submit" size="lg" className="mt-5 w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Register now</Button>
    </form>
  );
}
