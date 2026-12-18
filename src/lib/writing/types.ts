export type { DraftSections, SectionKey, CueCard, RoomFlag } from "../db/schema";

export const SECTION_LABELS = {
  opening: "Opening",
  stories: "The stories",
  couple: "Turning to the couple",
  toast: "The toast",
} as const;
