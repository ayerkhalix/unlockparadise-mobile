import type { PlaceDetail, PlaceSummary } from "../api/places";
import { guideLines, type GuideLine } from "./guide-text";

const categorySlugs = [
  "mountain-hikes",
  "islands",
  "beaches",
  "waterfalls",
  "rivers",
  "others",
  "restaurants",
  "coffee",
] as const;
export type GuideCategory = (typeof categorySlugs)[number];

export function guideCategory(rows: PlaceSummary["place_categories"] = []) {
  for (const { categories } of rows) {
    const known = categorySlugs.find((slug) => slug === categories.slug);
    if (known) return known;
  }
}

const factLabels = {
  hike: "Hike time",
  walk: "Walk time",
  difficulty: "Difficulty",
  boatTime: "Boat ride time",
  boatFee: "Boat fare",
  entryFee: "Entrance fee",
  guideFee: "Guide fee",
  travel: "Travel time",
  transport: "Transport",
} as const;
const visitLabels = {
  access: "Access point",
  jumpOff: "Jump-off point",
  boarding: "Boarding area",
  guide: "Guide",
  tip: "Visitor tip",
  transport: factLabels.transport,
} as const;

type FactKind = keyof typeof factLabels;
export type VisitKind = keyof typeof visitLabels;
export type GuideFact = GuideLine & { kind: FactKind; label: string };
export type GuideVisit = GuideLine & { kind: VisitKind; label: string };
type LabeledLine = GuideLine & { label: string };

const fieldNames = new Map<
  string,
  FactKind | VisitKind | "activities" | "facebook" | "instagram"
>([
  ["hike time", "hike"],
  ["hike duration", "hike"],
  ["hiking time", "hike"],
  ["walk time", "walk"],
  ["walking time", "walk"],
  ["difficulty", "difficulty"],
  ["hike difficulty", "difficulty"],
  ["travel time", "travel"],
  ["travel duration", "travel"],
  ["boat ride fee", "boatFee"],
  ["boat fare", "boatFee"],
  ["boat ride price", "boatFee"],
  ["boat ride time", "boatTime"],
  ["boat travel time", "boatTime"],
  ["boat ride duration", "boatTime"],
  ["guide fee", "guideFee"],
  ["tour guide fee", "guideFee"],
  ["entrance fee", "entryFee"],
  ["entry fee", "entryFee"],
  ["transport", "transport"],
  ["transportation", "transport"],
  ["access point", "access"],
  ["jump off", "jumpOff"],
  ["jump off point", "jumpOff"],
  ["drop off", "jumpOff"],
  ["acquire boat here", "boarding"],
  ["boarding area", "boarding"],
  ["departure port", "boarding"],
  ["guide", "guide"],
  ["guide availability", "guide"],
  ["tip", "tip"],
  ["visitor tip", "tip"],
  ["precautions", "tip"],
  ["safety", "tip"],
  ["activities", "activities"],
  ["highlights", "activities"],
  ["fb", "facebook"],
  ["facebook", "facebook"],
  ["ig", "instagram"],
  ["instagram", "instagram"],
]);

const firstFacts: Record<GuideCategory, readonly FactKind[]> = {
  "mountain-hikes": ["hike", "walk", "difficulty", "travel"],
  islands: ["boatFee", "boatTime", "travel", "transport"],
  beaches: ["travel", "transport"],
  waterfalls: ["hike", "walk", "difficulty", "travel"],
  rivers: ["hike", "walk", "difficulty", "travel"],
  others: ["entryFee", "guideFee", "walk", "hike", "difficulty", "travel"],
  restaurants: ["travel", "transport"],
  coffee: ["travel", "transport"],
};
const factKeys = Object.keys(factLabels) as FactKind[];
const priority = (category?: GuideCategory) =>
  category ? firstFacts[category] : factKeys;

function meaningful(value?: string | null) {
  const text = value?.trim() ?? "";
  return /^(?:[-–—]+|n\/?a|not available)$/i.test(text) ? "" : text;
}

export function savedMapAction(item: GuideVisit) {
  if (
    item.links.length !== 1 ||
    !/^(?:click here|here|on maps below)$/i.test(item.text)
  )
    return;
  if (
    !/^https?:\/\/(?:maps\.app\.goo\.gl\/|maps\.(?:google\.com|apple\.com)\/|(?:www\.)?google\.com\/maps(?:[/?]|$)|goo\.gl\/maps\/)/i.test(
      item.links[0].url,
    )
  )
    return;
  switch (item.kind) {
    case "access":
      return "View access point";
    case "jumpOff":
      return "View jump-off point";
    case "boarding":
      return "View boarding location";
  }
}

function identityKey(line: GuideLine) {
  return `${line.text.toLowerCase()}|${line.links.map((link) => link.url).join("|")}`;
}

function distinct<T extends GuideLine & { label?: string }>(lines: T[]) {
  return [
    ...new Map(
      lines.map((line) => [`${line.label ?? ""}|${identityKey(line)}`, line]),
    ).values(),
  ];
}

export function destinationGuide(
  place: PlaceSummary,
  detail?: PlaceDetail["place_details"],
  category?: GuideCategory,
  display?: Record<string, boolean>,
) {
  const facts: GuideFact[] = [];
  const visit: GuideVisit[] = [];
  const about: GuideLine[] = [];
  const notes: GuideLine[] = [];
  const credits: LabeledLine[] = [];
  const socialLinks: LabeledLine[] = [];
  const highlights: GuideLine[] = (
    display?.assets === false ? [] : place.assets
  ).flatMap((value) => guideLines(value));
  const preferred = priority(category);
  const record = (kind: FactKind | VisitKind, line: GuideLine) => {
    if (kind === "transport" && category && !preferred.includes(kind)) {
      visit.push({ ...line, kind, label: visitLabels[kind] });
    } else if (Object.hasOwn(factLabels, kind)) {
      const fact = kind as FactKind;
      facts.push({ ...line, kind: fact, label: factLabels[fact] });
    } else {
      const row = kind as VisitKind;
      visit.push({ ...line, kind: row, label: visitLabels[row] });
    }
  };

  const description = guideLines(detail?.description);
  const content =
    display?.description === false
      ? []
      : description.length
        ? description
        : guideLines(detail?.content);
  let practical = false;
  for (const line of content) {
    const text = meaningful(line.text.replace(/^(?:[•*]|[-–—]\s)\s*/, ""));
    if (!text) continue;
    if (/^must knows?\s*[;:!.]?$/i.test(text) && !line.links.length) {
      practical = true;
      continue;
    }
    if (/^follow their socials[!:.]?$/i.test(text) && !line.links.length)
      continue;

    const credit =
      /^(hiked by|contributed by|photos? by|written by|guide by)\s*[:-]?\s+(.+)$/i.exec(
        text,
      );
    if (credit) {
      const label = credit[1].toLowerCase();
      credits.push({
        ...line,
        text: credit[2],
        label: label[0].toUpperCase() + label.slice(1),
      });
      continue;
    }
    const field = /^(.*?)(?:\s+[-–—]\s*|\s*[:/]\s*)(.*)$/.exec(text);
    const kind = fieldNames.get(
      field?.[1]?.trim().toLowerCase().replace(/[-–—]/g, " ") ?? "",
    );
    if (kind && field) {
      const value = meaningful(field[2]);
      if (!value) continue;
      const item = { ...line, text: value };
      if (kind === "facebook" || kind === "instagram") {
        socialLinks.push({
          ...item,
          label: kind === "facebook" ? "Facebook" : "Instagram",
        });
      } else if (kind === "activities") {
        if (display?.assets !== false) highlights.push(item);
      } else {
        record(kind, item);
      }
      continue;
    }
    if (/^(?:there (?:are|is) no|no) (?:tour )?guides?\b/i.test(text)) {
      record("guide", { ...line, text });
      continue;
    }
    (practical ? notes : about).push({ ...line, text });
  }

  const curated = detail?.guide_facts ?? {};
  const explicit = [
    ["difficulty", "difficulty"],
    ["entrance_fee", "entryFee"],
    ["boat_fare", "boatFee"],
    ["guide_fee", "guideFee"],
  ] as const;
  for (const [key, kind] of explicit) {
    const text = curated[key]?.trim();
    if (!text) continue;
    for (let index = facts.length - 1; index >= 0; index -= 1) {
      if (facts[index].kind === kind) facts.splice(index, 1);
    }
    record(kind, { text, links: [] });
  }
  if (curated.contributor) {
    credits.splice(0, credits.length, {
      label: "Contributor credit",
      text: curated.contributor,
      links: [],
    });
  }
  for (const [key, label] of [
    ["website", "Website"],
    ["facebook", "Facebook"],
    ["instagram", "Instagram"],
    ["booking_url", "Booking"],
  ] as const) {
    const value = curated[key];
    if (!value?.startsWith("https://")) continue;
    try {
      const url = new URL(value);
      if (url.username || url.password) continue;
      const index = socialLinks.findIndex((item) => item.label === label);
      const item = { label, text: label, links: [{ label, url: url.href }] };
      if (index < 0) socialLinks.push(item);
      else socialLinks[index] = item;
    } catch {
      // Invalid imported links stay hidden.
    }
  }
  const fallbackFacts = {
    hike: detail?.hike_minutes,
    boatTime: detail?.boat_minutes,
    travel: place.travel_minutes,
  } as const;
  for (const kind of Object.keys(
    fallbackFacts,
  ) as (keyof typeof fallbackFacts)[]) {
    const value = fallbackFacts[kind];
    if (value != null && !facts.some((fact) => fact.kind === kind)) {
      record(kind, { text: `${value} min`, links: [] });
    }
  }
  const transport = place.accessibility
    .map(meaningful)
    .filter(Boolean)
    .join(" · ");
  if (
    transport &&
    ![...facts, ...visit].some((item) => item.kind === "transport")
  ) {
    record("transport", { text: transport, links: [] });
  }
  const departure = meaningful(detail?.departure_port);
  if (departure && !visit.some((item) => item.kind === "boarding")) {
    record("boarding", { text: departure, links: [] });
  }
  if (
    !visit.some(
      (item) =>
        item.kind === "access" ||
        item.kind === "jumpOff" ||
        item.kind === "boarding",
    )
  ) {
    for (const point of detail?.access_points ?? []) {
      const name = meaningful(point.name);
      if (name) record("access", { text: name, links: [] });
    }
  }
  if (!about.length && display?.description !== false)
    about.push(
      ...guideLines(detail?.excerpt).filter(({ text }) => meaningful(text)),
    );
  notes.push(...guideLines(detail?.travel_notes));

  const order = [...new Set([...preferred, ...factKeys])];
  return {
    facts: distinct(
      facts.filter(
        (fact) =>
          (fact.kind !== "transport" || display?.accessible_by !== false) &&
          (fact.kind !== "travel" || display?.travel_time !== false),
      ),
    ).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)),
    visit: distinct(
      visit.filter(
        (item) => display?.accessible_by !== false || item.kind !== "transport",
      ),
    ),
    about: distinct(about),
    notes: distinct(notes).filter(
      (line) =>
        ![...about, ...visit, ...facts].some(
          (item) => identityKey(line) === identityKey(item),
        ),
    ),
    credits: distinct(credits),
    socialLinks: distinct(socialLinks),
    highlights: distinct(highlights.filter(({ text }) => meaningful(text))),
  };
}
