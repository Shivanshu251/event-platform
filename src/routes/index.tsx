import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, Palette, PartyPopper, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/utsav/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "UTSAV — Let's make some unforgettable memories" },
      { name: "description", content: "Create events, design landing pages without code, and collect free registrations with UTSAV." },
      { property: "og:title", content: "UTSAV — Event pages & free registrations" },
      { property: "og:description", content: "Create, design, publish and collect registrations in minutes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const STEPS = [
  { icon: PartyPopper, title: "Create", text: "Add your event details, date, venue and free ticket types.", tone: "bg-pink" },
  { icon: Palette, title: "Design", text: "Build a beautiful landing page with sections, themes and images — no code.", tone: "bg-yellow" },
  { icon: Rocket, title: "Publish", text: "Get a shareable link like /event/techfest-2027 in one click.", tone: "bg-blue" },
  { icon: ClipboardList, title: "Collect registrations", text: "Custom forms, seat limits, ticket IDs and CSV exports.", tone: "bg-mint" },
];

function Index() {
  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden bg-hero">
        <div className="mx-auto flex max-w-5xl flex-col items-center px-4 py-20 text-center sm:py-28">
          <Logo tagline size="lg" />
          <h1 className="mt-10 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">Beautiful event pages. <span className="text-primary">Free</span> registrations.</h1>
          <p className="mt-4 max-w-xl text-lg text-muted-foreground">Create your event, design its page, publish a link and watch the sign-ups roll in — all from one cheerful dashboard.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="rounded-full px-8"><Link to="/signup">Create your event</Link></Button>
            <Button asChild size="lg" variant="outline" className="rounded-full bg-card px-8"><Link to="/login">Login</Link></Button>
          </div>
          <Link to="/event/$slug" params={{ slug: "utsav-fest-2027" }} className="mt-6 text-sm font-semibold text-secondary underline">See a sample event →</Link>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">How it works</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.title} className={`${s.tone} rounded-2xl p-6 shadow-soft`}>
              <div className="flex items-center justify-between"><span className="grid size-11 place-items-center rounded-xl bg-card"><s.icon className="size-5 text-primary" /></span><span className="font-heading text-3xl font-bold text-foreground/20">{i + 1}</span></div>
              <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
      </section>
      <footer className="border-t border-border bg-lavender/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 sm:flex-row">
          <Logo />
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} UTSAV · Let's make some unforgettable memories</p>
        </div>
      </footer>
    </div>
  );
}
