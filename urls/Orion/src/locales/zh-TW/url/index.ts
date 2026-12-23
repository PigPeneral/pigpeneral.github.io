import type { UrlTexts } from "../../types";
import { schemes } from "./schemes";
import { ports } from "./ports";
import { tlds, secondLevel } from "./tlds";
import { hosting } from "./hosting";
import { sites } from "./sites";
import { subdomains } from "./subdomains";
import { paths } from "./paths";
import { extensions } from "./extensions";
import { queryKeys } from "./queryKeys";

export const url: UrlTexts = { schemes, ports, tlds, secondLevel, hosting, sites, subdomains, paths, extensions, queryKeys };
