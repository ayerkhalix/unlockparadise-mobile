import { router } from "expo-router";
import type { NotificationTarget } from "./push-intent";

export function openNotification(
  target: NotificationTarget,
  deliveryId?: string,
) {
  if (target.type === "trip") {
    router.push({
      pathname: "/trip/[id]",
      params: {
        id: target.trip_id,
        day: target.day_id,
        stop: target.stop_id,
      },
    });
  } else if (target.type === "bucketlist") {
    router.navigate("/saved");
  } else if (target.place_id) {
    router.push({ pathname: "/place/[id]", params: { id: target.place_id } });
  } else {
    router.navigate({
      pathname: "/destinations",
      params: {
        push: deliveryId ?? `inbox:${Date.now()}`,
        area: target.area,
        category: target.category,
      },
    });
  }
}
