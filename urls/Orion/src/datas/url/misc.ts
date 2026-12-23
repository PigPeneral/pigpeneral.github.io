// 釣魚網址統計上常出現的字眼
export const PHISH_WORDS = ["login", "signin", "verify", "verification", "secure", "account", "update", "confirm", "wallet", "bonus", "free", "gift", "prize", "refund", "unlock", "suspended", "billing"] as const;

// 第一層路徑若是語言代碼，常代表多語系網站
export const LANG_CODES = ["en", "zh", "ja", "ko", "fr", "de", "es", "pt", "ru", "it", "vi", "th", "id", "zh-tw", "zh-cn", "zh-hk", "zh-hant", "zh-hans", "en-us", "en-gb", "ja-jp", "ko-kr"] as const;
