import type { MembershipHistory } from "@/lib/api/account";

export function getMembershipStatus(
  premium: boolean,
  history: MembershipHistory | undefined,
  checkedAt: number,
) {
  const records = history?.premium === premium ? history.data : undefined;
  if (premium) {
    const plan = records?.find(
      (item) =>
        (item.status === "active" || item.status === "cancelled") &&
        item.paid_through &&
        Date.parse(item.paid_through) > checkedAt,
    );
    return { state: "active", plan } as const;
  }

  if (!records) return { state: "unknown", plan: undefined } as const;

  let lastEnd = -Infinity;
  let lastPass: MembershipHistory["data"][number] | undefined;
  for (const item of records) {
    if (!["active", "cancelled", "lapsed", "expired"].includes(item.status))
      continue;
    const endedAt = Date.parse(item.paid_through ?? "");
    if (endedAt <= checkedAt && endedAt > lastEnd) {
      lastEnd = endedAt;
      lastPass = item;
    }
  }
  return { state: lastPass ? "expired" : "free", plan: lastPass } as const;
}
