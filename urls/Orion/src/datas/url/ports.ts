import type { DataEntry } from "./types";

export const PORTS = {
	21: {},
	22: { level: "guess" },
	25: { level: "guess" },
	80: {},
	443: {},
	3000: { level: "guess" },
	3306: { level: "warn" },
	3389: { level: "warn" },
	4173: { level: "guess" },
	5173: { level: "guess" },
	5432: { level: "warn" },
	6379: { level: "warn" },
	8000: { level: "guess" },
	8080: { level: "guess" },
	8443: { level: "guess" },
	8888: { level: "guess" },
	27017: { level: "warn" },
} as const satisfies Record<string | number, DataEntry>;
export type PortKey = keyof typeof PORTS;
