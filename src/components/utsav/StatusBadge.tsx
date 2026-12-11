const STYLES: Record<string, string> = {
  draft: "bg-yellow", published: "bg-mint", closed: "bg-blue", taken_down: "bg-pink",
};
const LABELS: Record<string, string> = { draft: "Draft", published: "Published", closed: "Closed", taken_down: "Taken down" };

export function StatusBadge({ status }: { status: string }) {
  return <span className={`${STYLES[status] ?? "bg-muted"} inline-flex rounded-full px-3 py-1 text-xs font-bold text-foreground`}>{LABELS[status] ?? status}</span>;
}
