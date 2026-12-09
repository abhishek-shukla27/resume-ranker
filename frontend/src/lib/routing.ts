import type { MeResponse } from "@/lib/types";

export function getNextRoute(me: MeResponse): string {
  if (me.sign_in_provider === "password" && !me.email_verified) {
    return "/verify-email";
  }
  if (me.needs_onboarding) {
    return "/onboarding";
  }
  return "/dashboard";
}
