export function sendEvent(name: "tool_message_generated" | "tool_converted", props: Record<string, string>) {
  try {
    navigator.sendBeacon?.("/api/events", new Blob([JSON.stringify({ name, props })], { type: "application/json" }));
  } catch {
    /* analytics must never break the page */
  }
}
