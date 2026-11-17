import { z } from "zod";
import { authStorage } from "@/lib/auth/supabase";

export const reviewDraft = z.object({
  rating: z.number().int().min(0).max(5),
  title: z.string().max(80),
  body: z.string().max(10000),
  updatedAt: z.iso.datetime({ offset: true }).optional(),
});
export type ReviewDraft = z.infer<typeof reviewDraft>;

export function draftKey(owner: string, place: string, reviewId?: string) {
  return `upd.review.${owner}.${place}.${reviewId ?? "new"}`;
}

export async function loadDraft(key: string) {
  const raw = await authStorage.getItem(key);
  return raw ? reviewDraft.parse(JSON.parse(raw)) : undefined;
}

export async function hiddenAuthors(owner: string) {
  const raw = await authStorage.getItem(`upd.review-hidden.${owner}`);
  return raw ? z.array(z.uuid()).parse(JSON.parse(raw)) : [];
}

export function saveHiddenAuthors(owner: string, authors: string[]) {
  return authStorage.setItem(
    `upd.review-hidden.${owner}`,
    JSON.stringify(authors),
  );
}
