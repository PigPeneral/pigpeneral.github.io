import type { DataEntry } from "./types";

export const HOSTING = {
	"github.io": {},
	"gitlab.io": {},
	"netlify.app": {},
	"vercel.app": {},
	"pages.dev": {},
	"workers.dev": {},
	"web.app": {},
	"firebaseapp.com": {},
	"herokuapp.com": {},
	"onrender.com": {},
	"blogspot.com": {},
	"wordpress.com": {},
	"ngrok.io": { level: "guess" },
	"ngrok-free.app": { level: "guess" },
	"trycloudflare.com": { level: "guess" },
} as const satisfies Record<string | number, DataEntry>;
export type HostingKey = keyof typeof HOSTING;
