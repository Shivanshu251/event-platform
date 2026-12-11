import type { Database } from "@/integrations/supabase/types";

export type EventRow = Database["public"]["Tables"]["events"]["Row"];
export type TicketRow = Database["public"]["Tables"]["ticket_categories"]["Row"];
export type RegistrationRow = Database["public"]["Tables"]["registrations"]["Row"];

export type SectionType =
  | "about"
  | "schedule"
  | "speakers"
  | "sponsors"
  | "venue"
  | "faqs"
  | "contact";

export interface ScheduleItem { time: string; title: string }
export interface Speaker { photo: string; name: string; role: string; bio: string }
export interface Sponsor { logo: string; name: string; link: string }
export interface Faq { q: string; a: string }

export interface SectionContent {
  text?: string;
  items?: ScheduleItem[];
  speakers?: Speaker[];
  sponsors?: Sponsor[];
  address?: string;
  mapLink?: string;
  faqs?: Faq[];
}

export interface Section {
  id: string;
  type: SectionType;
  enabled: boolean;
  title: string;
  content: SectionContent;
}

export interface PageTheme { primary: string; background: string; font: string }

export interface PageConfig {
  template: "confetti" | "minimal";
  theme: PageTheme;
  headline: string;
  highlights: string[];
  sections: Section[];
}

export type FieldType =
  | "text" | "textarea" | "email" | "phone" | "number"
  | "select" | "radio" | "checkbox" | "date";

export interface FormField {
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string[];
  validation: { min?: number; max?: number };
}

export const SECTION_LABELS: Record<SectionType, string> = {
  about: "About the Event",
  schedule: "Event Schedule",
  speakers: "Speakers / Guests",
  sponsors: "Sponsors",
  venue: "Venue Details",
  faqs: "FAQs",
  contact: "Contact Information",
};

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: "Short text", textarea: "Long text", email: "Email", phone: "Phone",
  number: "Number", select: "Dropdown", radio: "Radio", checkbox: "Checkbox", date: "Date",
};

export const PRIMARY_COLORS = ["#D6457A", "#4C8DF6", "#2FA37A", "#8E5BD6", "#E07B39", "#3B2F4A"];
export const BACKGROUND_COLORS = ["#FFFDF9", "#FDE2E4", "#FFF4CC", "#DCEBFF", "#E0F5EC", "#EADCF8"];
export const FONTS = ["Poppins", "Nunito", "Playfair Display", "Space Grotesk"];

export const CATEGORIES = ["Festival", "Conference", "Workshop", "Hackathon", "Meetup", "Concert", "Sports", "Webinar", "Other"];

export function uid(prefix = "s") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function newSection(type: SectionType): Section {
  const content: SectionContent =
    type === "schedule" ? { items: [{ time: "10:00", title: "Opening" }] }
    : type === "speakers" ? { speakers: [] }
    : type === "sponsors" ? { sponsors: [] }
    : type === "faqs" ? { faqs: [{ q: "Is registration free?", a: "Yes, completely free!" }] }
    : type === "venue" ? { address: "", mapLink: "" }
    : { text: "" };
  return { id: uid(), type, enabled: true, title: SECTION_LABELS[type], content };
}

export function defaultPageConfig(): PageConfig {
  return {
    template: "confetti",
    theme: { primary: "#D6457A", background: "#FFFDF9", font: "Poppins" },
    headline: "",
    highlights: [],
    sections: [newSection("about"), newSection("schedule"), newSection("venue"), newSection("faqs"), newSection("contact")],
  };
}

export function parsePageConfig(raw: unknown): PageConfig {
  const d = defaultPageConfig();
  if (!raw || typeof raw !== "object") return d;
  const r = raw as Partial<PageConfig>;
  return {
    template: r.template === "minimal" ? "minimal" : "confetti",
    theme: { ...d.theme, ...(r.theme ?? {}) },
    headline: r.headline ?? "",
    highlights: Array.isArray(r.highlights) ? r.highlights : [],
    sections: Array.isArray(r.sections) ? r.sections : d.sections,
  };
}

export function parseFormFields(raw: unknown): FormField[] {
  return Array.isArray(raw) ? (raw as FormField[]) : [];
}

export const FIELD_PRESETS: Array<Omit<FormField, "key"> & { key: string }> = [
  { key: "full_name", label: "Full name", type: "text", required: true, options: [], validation: {} },
  { key: "email", label: "Email", type: "email", required: true, options: [], validation: {} },
  { key: "phone", label: "Phone", type: "phone", required: false, options: [], validation: {} },
  { key: "college", label: "College / University", type: "text", required: false, options: [], validation: {} },
  { key: "course", label: "Course / Branch", type: "text", required: false, options: [], validation: {} },
  { key: "year", label: "Year of study", type: "select", required: false, options: ["1st", "2nd", "3rd", "4th", "Other"], validation: {} },
  { key: "company", label: "Company", type: "text", required: false, options: [], validation: {} },
  { key: "designation", label: "Designation", type: "text", required: false, options: [], validation: {} },
  { key: "age", label: "Age", type: "number", required: false, options: [], validation: { min: 1, max: 120 } },
  { key: "gender", label: "Gender", type: "radio", required: false, options: ["Female", "Male", "Non-binary", "Prefer not to say"], validation: {} },
  { key: "address", label: "Address", type: "textarea", required: false, options: [], validation: {} },
];

export function defaultFormFields(): FormField[] {
  return FIELD_PRESETS.slice(0, 3).map((f) => ({ ...f }));
}

export function slugify(name: string) {
  return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "event";
}

export type RegState = "open" | "not_open" | "closed" | "sold_out";

export function registrationState(ev: Pick<EventRow, "status" | "reg_start" | "reg_end" | "max_registrations" | "registered_count">, tickets: Pick<TicketRow, "quantity" | "registered_count">[], now = new Date()): RegState {
  if (ev.status !== "published") return "closed";
  if (ev.reg_start && now < new Date(ev.reg_start)) return "not_open";
  if (ev.reg_end && now > new Date(ev.reg_end)) return "closed";
  if (ev.max_registrations != null && ev.registered_count >= ev.max_registrations) return "sold_out";
  if (tickets.length === 0 || tickets.every((t) => t.registered_count >= t.quantity)) return "sold_out";
  return "open";
}

export function seatsLeft(ev: Pick<EventRow, "max_registrations" | "registered_count">, t: Pick<TicketRow, "quantity" | "registered_count">) {
  const tLeft = Math.max(0, t.quantity - t.registered_count);
  if (ev.max_registrations == null) return tLeft;
  return Math.min(tLeft, Math.max(0, ev.max_registrations - ev.registered_count));
}

export const REG_ERRORS: Record<string, string> = {
  EVENT_NOT_FOUND: "This event isn't available.",
  REG_CLOSED: "Registrations are closed for this event.",
  REG_NOT_OPEN: "Registrations haven't opened yet.",
  SOLD_OUT: "Sorry, this event is sold out.",
  TICKET_SOLD_OUT: "This ticket category just sold out. Please pick another.",
  INVALID_TICKET: "Please choose a valid ticket category.",
  INVALID_ANSWERS: "Something is wrong with your answers.",
};

export function friendlyRegError(message: string) {
  const [code, label] = message.split(":");
  if (code === "FIELD_REQUIRED") return `"${label}" is required.`;
  if (code === "FIELD_INVALID") return `"${label}" doesn't look right.`;
  return REG_ERRORS[code ?? ""] ?? "Registration failed. Please try again.";
}

export function formatDate(d: string | null) {
  if (!d) return "Date TBA";
  return new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}
export function formatTime(t: string | null) {
  if (!t) return "";
  const [h, m] = t.split(":");
  const d = new Date(); d.setHours(Number(h), Number(m));
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}
