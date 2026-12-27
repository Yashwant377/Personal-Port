import type { Social } from "@/types";

export function isWebUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function publicSocials(items: Social[]): Social[] {
  return items.filter((item) => item.visible && isWebUrl(item.url));
}