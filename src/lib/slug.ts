import { nanoid } from "nanoid";

function slugifySegment(name: string): string {
  const s = name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s.length > 0 ? s : "character";
}

/** kebab-case base + short id for uniqueness */
export function generateSlug(displayName: string): string {
  return `${slugifySegment(displayName)}-${nanoid(4)}`;
}
