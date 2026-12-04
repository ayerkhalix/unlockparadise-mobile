import { z } from "zod";
import { config, validateApiOrigin } from "./config";
import { ApiError } from "./client";

const plansSchema = z.array(
  z.object({
    id: z.string().min(1),
    months: z.number().int().positive(),
    amount_centavos: z.number().int().positive(),
    currency: z.literal("PHP"),
  }),
);

export type MembershipPlan = z.infer<typeof plansSchema>[number];

export async function getPublicMembershipPlans(
  signal?: AbortSignal,
  fetcher: typeof fetch = fetch,
) {
  const { supabaseUrl, publishableKey } = config;
  if (!supabaseUrl || !publishableKey)
    throw new ApiError(503, "The plan catalog is unavailable.");

  const url = new URL(
    "/rest/v1/membership_plans",
    validateApiOrigin(supabaseUrl),
  );
  url.searchParams.set("select", "id,months,amount_centavos,currency");
  url.searchParams.set("active", "eq.true");
  url.searchParams.set("order", "months.asc");

  // Read the active-plan projection as anon, even for signed-in members.
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  const timer = setTimeout(abort, 12000);
  try {
    const response = await fetcher(url.toString(), {
      headers: { apikey: publishableKey, Accept: "application/json" },
      credentials: "omit",
      redirect: "error",
      signal: controller.signal,
    });
    if (!response.ok)
      throw new ApiError(response.status, "The plan catalog is unavailable.");
    return plansSchema.parse(await response.json());
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
