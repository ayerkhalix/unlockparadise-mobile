import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@/lib/query/provider";

const catalog = z.object({
  data: z.array(
    z.object({
      id: z.number(),
      slug: z.string().regex(/^[a-z0-9-]+$/),
      name: z.string(),
      price: z.number().nonnegative(),
      compareAtCentavos: z.number().nonnegative().nullish(),
      category: z.string(),
      color: z.string(),
      descriptor: z.string(),
      collection: z.string().optional(),
      collectionTagline: z.string().optional(),
      shortDescription: z.string(),
      about: z.string(),
      displayImage: z.string(),
      images: z.array(z.string()),
      imageAlts: z.array(z.string()).optional(),
      inStock: z.boolean(),
      sizes: z.array(z.string()),
      variants: z
        .array(
          z.object({
            label: z.string(),
            price_centavos: z.number().nonnegative(),
            stock: z.number().nonnegative().nullable(),
          }),
        )
        .optional(),
      highlights: z.array(z.string()),
      details: z.record(z.string(), z.string()),
      sizeGuide: z
        .array(
          z.object({
            size: z.string(),
            chest: z.string(),
            length: z.string(),
            shoulder: z.string(),
          }),
        )
        .optional(),
    }),
  ),
});

export type MerchProduct = z.infer<typeof catalog>["data"][number];

export function useMerchCatalog() {
  return useQuery({
    queryKey: ["public", "merch-catalog"],
    queryFn: ({ signal }) => api.get("/api/v1/catalog/", catalog, { signal }),
  });
}

const currency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});
export const merchPrice = (amount: number) => currency.format(amount);
