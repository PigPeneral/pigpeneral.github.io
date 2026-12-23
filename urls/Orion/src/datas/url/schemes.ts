import type { DataEntry } from "./types";

export const SCHEMES = {
	http: { level: "warn" },
	https: {},
	ftp: { level: "warn" },
	sftp: {},
	ssh: {},
	ws: { level: "guess" },
	wss: {},
	file: {},
	mailto: {},
	tel: {},
	sms: {},
	data: { level: "warn" },
	javascript: { level: "warn" },
	blob: {},
	about: {},
	"view-source": {},
} as const satisfies Record<string | number, DataEntry>;
export type SchemeKey = keyof typeof SCHEMES;

export const NO_AUTHORITY_SCHEMES = ["mailto", "tel", "sms", "data", "javascript", "blob", "about", "view-source"] as const;

export const DEFAULT_PORTS: Record<string, number> = {"http":80,"https":443,"ftp":21,"ssh":22,"sftp":22,"ws":80,"wss":443};
