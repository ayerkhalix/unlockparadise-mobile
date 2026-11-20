import { z } from "zod";
import { guideText } from "../media/guide-text";
import type { createApiClient } from "./client";

const id = z.uuid();
const reviewStatus = z.enum(["approved", "pending", "rejected"]);
const version = z.iso.datetime({ offset: true });
const rating = z.number().int().min(1).max(5);
const review = z.object({
  id,
  user_id: id.nullable(),
  author_name: z.string(),
  rating: z.number().int().min(0).max(5),
  title: z.string().nullish(),
  body: z.string().nullish(),
  status: reviewStatus,
  created_at: version,
  updated_at: version.nullish(),
  avatar: z
    .string()
    .regex(/^\/api\/avatars\/[\da-f-]{36}\/$/i)
    .nullish(),
  traveler_identity: z
    .object({
      review_id: id,
      archetype: z.string(),
    })
    .nullish(),
});

export type Review = z.infer<typeof review>;
export function reviewRating(
  reviews: readonly Pick<Review, "status" | "rating">[],
) {
  let total = 0;
  let count = 0;
  for (const { rating, status } of reviews) {
    if (status !== "approved" || rating < 1) continue;
    total += rating;
    count++;
  }
  return count ? { average: total / count, count } : null;
}
export type ReviewContent = { rating: number; title: string; body: string };
const reviewList = z.object({ data: z.array(review) });
const receipt = z.object({ data: z.object({ id, status: reviewStatus }) });
type Api = ReturnType<typeof createApiClient>;

export const reviewEngagement = z.array(
  z.object({
    review_id: id,
    likes: z.number().int().nonnegative(),
    liked: z.boolean(),
  }),
);

export async function getReviews(
  api: Api,
  owner: string,
  place: string,
  signal?: AbortSignal,
) {
  const result = await api.get(
    `/api/v1/reviews/?place_id=${id.parse(place)}`,
    reviewList,
    { auth: "required", owner, signal },
  );
  // Staff sessions can receive moderation rows through RLS. The consumer feed
  // displays approved reviews and the current author's own moderation state.
  return result.data.filter(
    (item) => item.status === "approved" || item.user_id === owner,
  );
}

export function reviewHtml(body: string, original?: string | null) {
  if (original && body === guideText(original)) return original;
  return body
    .trim()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\r?\n/g, "<br>");
}

const reviewContent = z.object({
  rating,
  title: z.string().trim().max(80),
  body: z.string().max(10000),
});

export function saveReview(
  api: Api,
  owner: string,
  place: string,
  content: ReviewContent,
  editing: { id: string; updated_at: string; body?: string | null } | undefined,
  signal?: AbortSignal,
) {
  const fields = reviewContent.parse({
    ...content,
    body: reviewHtml(content.body, editing?.body),
  });
  return editing
    ? api.patch(
        `/api/v1/reviews/${id.parse(editing.id)}/`,
        receipt,
        { ...fields, updated_at: version.parse(editing.updated_at) },
        owner,
        signal,
      )
    : api.write(
        "POST",
        "/api/v1/reviews/",
        receipt,
        { ...fields, place_id: id.parse(place) },
        owner,
        signal,
      );
}

export function deleteReview(
  api: Api,
  owner: string,
  reviewId: string,
  signal?: AbortSignal,
) {
  return api.write(
    "DELETE",
    `/api/v1/reviews/${id.parse(reviewId)}/`,
    z.object({ deleted: z.literal(true) }),
    {},
    owner,
    signal,
  );
}

export function likeReview(
  api: Api,
  owner: string,
  reviewId: string,
  liked: boolean,
  signal?: AbortSignal,
) {
  return api.write(
    "POST",
    "/api/v1/review-likes/",
    z.object({ liked: z.literal(liked) }),
    { review_id: id.parse(reviewId), liked },
    owner,
    signal,
  );
}

export function reportReview(
  api: Api,
  owner: string,
  name: string,
  email: string,
  reviewId: string,
  reason: string,
  signal?: AbortSignal,
) {
  return api.write(
    "POST",
    "/api/v1/contact/",
    z.object({ message: z.string().min(1) }),
    {
      name: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .parse(name || "Explorer"),
      email: z.email().parse(email),
      topic: "Other",
      message: `Destination review report\nReview reference: ${id.parse(reviewId)}\n\n${z.string().trim().min(1).max(1000).parse(reason)}`,
    },
    owner,
    signal,
  );
}
