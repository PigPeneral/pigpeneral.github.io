import type { GreetingTexts } from "../../locales/types";
import type { GreetingCtx } from "./context";
import { GREETING_DEFS } from "./defs";
import type { GreetingDef, GreetingId } from "./defs";

export interface Greeting {
	id: string;
	lines: string[];
	via: string;
}

const DEFS: readonly GreetingDef[] = GREETING_DEFS;

export function pickGreeting(ctx: GreetingCtx, lastId: string | null, texts: GreetingTexts): Greeting {
	// 該語言有寫這一句、條件符合、且不是上一句
	let pool = DEFS.filter((d) => texts.lines[d.id as GreetingId] && (d.when ? d.when(ctx) : true) && d.id !== lastId);
	// 第一次進站：有「重點」招呼語就優先用，第一印象最重要
	if (lastId === null) {
		const leads = pool.filter((d) => d.lead);
		if (leads.length) pool = leads;
	}
	const d = pool[Math.floor(Math.random() * pool.length)];
	if (!d) return { id: "none", lines: [], via: "" };
	const lines = texts.lines[d.id as GreetingId]!(ctx);
	return { id: d.id, lines, via: d.via };
}
