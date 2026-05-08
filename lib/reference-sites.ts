export const AVAILABLE_REFERENCE_SITES = {
  hypernative: "https://www.hypernative.io/blog",
  chainalysis: "https://www.chainalysis.com/blog/category/crime/",
  blocksec: "https://blocksec.com/blog",
} as const;

export type ReferenceSourceId = keyof typeof AVAILABLE_REFERENCE_SITES | "rekt";

export const DEFAULT_SOURCES: ReferenceSourceId[] = [
  "hypernative",
  "chainalysis",
  "blocksec",
  "rekt",
];
