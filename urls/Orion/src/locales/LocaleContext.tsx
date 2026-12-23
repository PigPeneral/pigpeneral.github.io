import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { detectLocale, getTexts, rememberLocale } from "./index";
import type { Locale } from "./index";
import type { Texts } from "./types";

interface LocaleValue {
	locale: Locale;
	setLocale: (l: Locale) => void;
	texts: Texts;
}

const Ctx = createContext<LocaleValue | null>(null);

export const LocaleProvider = ({ children }: { children: ReactNode }) => {
	const [locale, setLocale] = useState<Locale>(detectLocale);
	const value = useMemo(() => ({ locale, setLocale, texts: getTexts(locale) }), [locale]);

	useEffect(() => {
		document.documentElement.lang = locale;
		rememberLocale(locale);
	}, [locale]);

	return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

function useLocaleValue(): LocaleValue {
	const v = useContext(Ctx);
	if (!v) throw new Error("useTexts 必須在 <LocaleProvider> 內使用");
	return v;
}

export const useTexts = (): Texts => useLocaleValue().texts;
export const useLocale = () => {
	const { locale, setLocale } = useLocaleValue();
	return { locale, setLocale };
};
