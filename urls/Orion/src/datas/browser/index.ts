import { NAVS } from "./navs";
import { FINGERPRINTS } from "./fingerprint";
import type { InfoDef } from "./types";

export type { NavCategory, InfoDef } from "./types";

export type BrowserId = (typeof NAVS)[number]["id"] | (typeof FINGERPRINTS)[number]["id"];
export type BrowserDef = InfoDef<BrowserId>;

export const NAV_ITEMS: readonly BrowserDef[] = NAVS;
export const FINGERPRINT_ITEMS: readonly BrowserDef[] = FINGERPRINTS;
