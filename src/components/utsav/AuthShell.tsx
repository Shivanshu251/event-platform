import { Logo } from "./Logo";

export function AuthShell({ title, children, footer }: { title: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-hero px-4 py-10">
      <div className="mx-auto max-w-md">
        <Logo tagline size="lg" />
        <div className="mt-8 rounded-3xl bg-card p-6 shadow-soft sm:p-8">
          <h1 className="mb-6 text-2xl font-bold">{title}</h1>
          {children}
          <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>
        </div>
      </div>
    </div>
  );
}
