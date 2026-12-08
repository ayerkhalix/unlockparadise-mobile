import { DomUtils, parseDocument } from "htmlparser2";

export const websiteDocuments = {
  "/about/": "About",
  "/contact/": "Contact support",
  "/terms/": "Terms of Service",
  "/privacy-policy/": "Privacy Policy",
  "/refunds/": "Refund Policy",
} as const;

export type WebsiteDocumentPath = keyof typeof websiteDocuments;

export function isWebsiteDocument(path: string): path is WebsiteDocumentPath {
  return Object.hasOwn(websiteDocuments, path);
}

type Element = NonNullable<ReturnType<typeof DomUtils.findOne>>;
type Inline = { text: string; strong?: boolean; href?: string };
type Block =
  | { kind: "heading" | "paragraph" | "bullet" | "coda"; content: Inline[] }
  | { kind: "photo"; source: string; label: string };

export type PublicDocument = {
  title: string;
  updated?: string;
  introduction?: string;
  blocks: Block[];
  contacts?: { label: string; content: Inline[] }[];
};

const plain = (element: Element) => DomUtils.textContent(element).trim();
const withClass = (value: string) => (element: Element) =>
  element.attribs.class?.split(/\s+/).includes(value) ?? false;

function inline(element: Element, strong = false, href?: string): Inline[] {
  return element.children.flatMap((node): Inline[] => {
    if (node.type === "text")
      return [
        {
          text: node.data.replace(/\s+/g, " "),
          strong: strong || undefined,
          href,
        },
      ];
    if (node.type !== "tag") return [];
    if (node.name === "br") return [{ text: "\n", strong, href }];
    const content = inline(
      node,
      strong || node.name === "strong" || node.name === "b",
      node.name === "a" ? node.attribs.href : href,
    );
    return withClass("upd-contact__sub")(node)
      ? [{ text: "\n" }, ...content]
      : content;
  });
}

function readArticle(container: Element): Block[] {
  return container.children.flatMap((node): Block[] => {
    if (node.type !== "tag") return [];
    if (node.name === "p")
      return [
        {
          kind: withClass("upd-about__coda")(node) ? "coda" : "paragraph",
          content: inline(node),
        },
      ];
    if (/^h[2-4]$/.test(node.name))
      return [{ kind: "heading", content: inline(node) }];
    if (node.name === "ul" || node.name === "ol")
      return node.children
        .filter(
          (item): item is Element => item.type === "tag" && item.name === "li",
        )
        .map((item) => ({ kind: "bullet", content: inline(item) }));
    if (node.name === "figure") {
      const image = DomUtils.findOne((item) => item.name === "img", node);
      const source =
        image?.attribs["data-image-original"] ?? image?.attribs.src;
      if (source)
        return [{ kind: "photo", source, label: image?.attribs.alt ?? "" }];
    }
    return [];
  });
}

/** Read the published page content as data. No website markup or scripts are mounted. */
export function readWebsiteDocument(
  html: string,
  path: WebsiteDocumentPath,
): PublicDocument {
  const about = path === "/about/";
  const contact = path === "/contact/";
  const doc = parseDocument(html);
  const scope = DomUtils.findOne(
    withClass(about ? "upd-about" : contact ? "upd-soon" : "upd-legal"),
    doc,
  );
  const heading =
    scope && DomUtils.findOne((node) => node.name === "h1", scope);
  if (!scope || !heading) throw new Error("Page content unavailable");
  const title = plain(heading);
  if (
    (path === "/privacy-policy/" && !/^privacy policy$/i.test(title)) ||
    (path === "/terms/" &&
      !/^terms (?:of service|and conditions|& conditions)$/i.test(title))
  )
    throw new Error(
      "The published document does not match the requested policy",
    );

  if (contact) {
    const body = DomUtils.findOne(withClass("upd-soon__body"), scope);
    const intro =
      body &&
      DomUtils.findOne((node) => node.name === "p", body.children, false);
    const contacts = DomUtils.findAll(
      withClass("upd-contact__row"),
      scope,
    ).flatMap((row) => {
      const label = DomUtils.findOne((node) => node.name === "dt", row);
      const detail = DomUtils.findOne((node) => node.name === "dd", row);
      if (!label || !detail) return [];
      return [{ label: plain(label), content: inline(detail) }];
    });
    if (!intro || !contacts.length)
      throw new Error("Support details unavailable");
    return {
      title,
      introduction: plain(intro),
      blocks: [],
      contacts,
    };
  }

  const body = DomUtils.findOne(
    withClass(about ? "upd-about__body" : "upd-legal__doc"),
    scope,
  );
  if (!body) throw new Error("Article body unavailable");
  const blocks = readArticle(body);
  if (!blocks.length) throw new Error("Article has no readable content");
  const updated = DomUtils.findOne(withClass("upd-legal__updated"), scope);
  const introduction = DomUtils.findOne(withClass("upd-about__lede"), scope);
  const hero = about && DomUtils.findOne(withClass("upd-about__photo"), scope);
  if (hero) {
    const source = hero.attribs.style?.match(/url\(['"]?([^'")]+)['"]?\)/)?.[1];
    if (source)
      blocks.unshift({
        kind: "photo",
        source,
        label: hero.attribs["aria-label"] ?? "",
      });
  }
  return {
    title,
    updated: updated ? plain(updated) : undefined,
    introduction: introduction ? plain(introduction) : undefined,
    blocks,
  };
}
