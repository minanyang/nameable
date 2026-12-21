import { domainToASCII } from "node:url";
import type { Channel } from "../types.js";
import { appStore } from "./app-store.js";
import { claudePlugins } from "./claude-plugins.js";
import { crates } from "./crates.js";
import { cursor } from "./cursor.js";
import { docker } from "./docker.js";
import { domain } from "./domain.js";
import { gemini } from "./gemini.js";
import { github } from "./github.js";
import { githubRepo } from "./github-repo.js";
import { googlePlay } from "./google-play.js";
import { homebrew } from "./homebrew.js";
import { mcpRegistry } from "./mcp-registry.js";
import { jetbrains } from "./jetbrains.js";
import { npm } from "./npm.js";
import { nuget } from "./nuget.js";
import { openVsx } from "./open-vsx.js";
import { pub } from "./pub.js";
import { packagist } from "./packagist.js";
import { pypi } from "./pypi.js";
import { rubygems } from "./rubygems.js";
import { smithery } from "./smithery.js";
import { trademarkTw } from "./trademark-tw.js";
import { vscode } from "./vscode.js";

export const DEFAULT_TLDS: string[] = ["com", "dev"];

const fixed = [
  npm,
  pypi,
  crates,
  homebrew,
  rubygems,
  packagist,
  pub,
  nuget,
  docker,
  github,
  githubRepo,
  mcpRegistry,
  claudePlugins,
  cursor,
  gemini,
  vscode,
  openVsx,
  jetbrains,
  appStore,
  googlePlay,
  trademarkTw,
];

/** Deprecated channels: still accepted in `only`, never checked by default. */
const retired = [smithery];

export type Selection = {
  /** Channel ids to keep: `npm`, `github`, `domain` (every TLD in `tlds`) or `domain:<tld>`. */
  only?: string[];
  tlds?: string[];
};

export function channelIds(): string[] {
  return [...fixed.map((c) => c.id), "domain", "domain:<tld>", ...retired.map((c) => c.id)];
}

/** A domain channel for a TLD as typed (`.dev`, `COM`, `рф`), or an error for one it cannot check. */
function domainFor(raw: string): Channel {
  const display = raw.trim().replace(/^\./, "").toLowerCase();
  if (!display) throw new Error("a domain channel needs a TLD, as in domain:dev");
  if (display.includes(".")) {
    throw new Error(`"${display}" has several labels; only top-level domains are supported`);
  }
  const ascii = domainToASCII(display);
  // A TLD is one DNS label: letters and digits with inner hyphens (punycode included).
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(ascii))
    throw new Error(`"${display}" is not a valid TLD`);
  return domain(ascii, display);
}

const unique = (channels: Channel[]) =>
  channels.filter((c, i) => channels.findIndex((p) => p.id === c.id) === i);

/** The most TLDs one check takes: each is one more channel per name, and whois servers allow one query at a time. */
export const MAX_TLDS = 20;

export function selectChannels({ only, tlds = DEFAULT_TLDS }: Selection = {}): Channel[] {
  const all = unique([...fixed, ...tlds.map(domainFor)]);
  if (!only?.length) {
    if (all.filter((c) => c.category === "domain").length > MAX_TLDS) {
      throw new Error(`at most ${MAX_TLDS} TLDs at a time`);
    }
    return all;
  }

  const picked: Channel[] = [];
  for (const raw of only) {
    const id = raw.trim().toLowerCase();
    if (id === "domain") {
      picked.push(...all.filter((c) => c.category === "domain"));
    } else if (id.startsWith("domain:")) {
      picked.push(domainFor(raw.trim().slice("domain:".length)));
    } else {
      const channel = [...fixed, ...retired].find((c) => c.id === id);
      if (!channel)
        throw new Error(`unknown channel "${raw}"; expected one of: ${channelIds().join(", ")}`);
      picked.push(channel);
    }
  }
  const chosen = unique(picked);
  // Counted once channels are resolved: `domain:` entries in --only count too, and рф is xn--p1ai.
  if (chosen.filter((c) => c.category === "domain").length > MAX_TLDS) {
    throw new Error(`at most ${MAX_TLDS} TLDs at a time`);
  }
  // TLDs given for a check that looks up no domain would be silently ignored.
  if (tlds !== DEFAULT_TLDS && !chosen.some((c) => c.category === "domain")) {
    throw new Error("TLDs apply to domains; add domain to the channels");
  }
  return chosen;
}
