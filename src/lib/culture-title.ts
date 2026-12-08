export const cultureTitles = [
  "Culture Explorer",
  "Man of Culture",
  "Woman of Culture",
] as const;
export type CultureTitle = (typeof cultureTitles)[number];

export function readCultureTitle(value: unknown): CultureTitle | undefined {
  return cultureTitles.find((title) => title === value);
}
