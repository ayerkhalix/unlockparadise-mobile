/** Deliberate plain-text adapter: no HTML, scripts, embeds or links are executed. */
export function guideText(value: string | null | undefined) {
  const entities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
  };
  return (value || "")
    .slice(0, 100000)
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<\/?(?:p|div|h[1-6]|br|ul|ol)\b[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(
      /&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,
      (match, entity: string) => {
        if (!entity.startsWith("#"))
          return entities[entity.toLowerCase()] || match;
        const code =
          entity[1].toLowerCase() === "x"
            ? parseInt(entity.slice(2), 16)
            : Number(entity.slice(1));
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
      },
    )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type GuideLink = { label: string; url: string };
export type GuideLine = { text: string; links: GuideLink[] };

function externalUrl(value: string) {
  const url = guideText(value);
  if (!/^https?:\/\//i.test(url) || /[\s\\]/.test(url)) return;
  try {
    const parsed = new URL(url);
    return parsed.hostname && !parsed.username && !parsed.password
      ? parsed.href
      : undefined;
  } catch {
    return undefined;
  }
}

export function guideLines(value: string | null | undefined): GuideLine[] {
  const links: GuideLink[] = [];
  const marked = (value ?? "")
    .slice(0, 100000)
    .replace(/[\uE000\uE001]/g, "")
    .replace(
      /<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi,
      (anchor, attrs: string, body: string) => {
        const href =
          /(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
        const url = href && externalUrl(href[1] ?? href[2] ?? href[3]);
        if (!url) return anchor;
        const label = guideText(body) || url;
        const index = links.push({ label, url }) - 1;
        return `${label.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}\uE000${index}\uE001`;
      },
    );
  return guideText(marked)
    .split(/\r?\n/)
    .flatMap((line) => {
      const references: GuideLink[] = [];
      const text = line
        .replace(/\uE000(\d+)\uE001/g, (_, index: string) => {
          const link = links[Number(index)];
          if (link) references.push(link);
          return "";
        })
        .replace(/[ \t]+/g, " ")
        .trim();
      for (const [match] of text.matchAll(/https?:\/\/[^\s<>"']+/gi)) {
        const label = match.replace(/[.,;!?]+$/, "");
        const url = externalUrl(label);
        if (url) references.push({ label, url });
      }
      return text
        ? [
            {
              text,
              links: [
                ...new Map(references.map((link) => [link.url, link])).values(),
              ],
            },
          ]
        : [];
    });
}
