import { createFileRoute } from "@tanstack/react-router";
import { EventWizard } from "@/components/utsav/EventWizard";

export const Route = createFileRoute("/_authenticated/dashboard/events/new")({
  head: () => ({ meta: [{ title: "New event — UTSAV" }, { name: "description", content: "Create a new event." }, { property: "og:title", content: "New event — UTSAV" }, { property: "og:description", content: "Create a new event." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: NewEvent,
});

function NewEvent() {
  const { userId } = Route.useRouteContext();
  return <EventWizard userId={userId} />;
}
