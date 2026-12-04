import { useQuery } from "@tanstack/react-query";
import { fetch } from "expo/fetch";
import {
  getPublicMembershipPlans,
  type MembershipPlan,
} from "@/lib/api/membership-plans";

const php = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function useMembershipPlans() {
  return useQuery({
    queryKey: ["public", "membership-plans"],
    queryFn: ({ signal }) => getPublicMembershipPlans(signal, fetch),
  });
}

export function passDuration(months: number) {
  if (months === 12) return "1 year";
  return `${months} ${months === 1 ? "month" : "months"}`;
}

export function passPrice(plan: MembershipPlan) {
  return php.format(plan.amount_centavos / 100);
}

export function passSavings(plan: MembershipPlan, monthly?: MembershipPlan) {
  if (!monthly || plan.months <= 1) return 0;
  const baseline = monthly.amount_centavos * plan.months;
  return Math.max(
    0,
    Math.round(((baseline - plan.amount_centavos) / baseline) * 1000) / 10,
  );
}
