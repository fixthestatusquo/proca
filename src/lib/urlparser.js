/*
        var urlParams = new URLSearchParams(window.location.search);
        params.values = {};
        [
          "firstname",
          "lastname",
          "email",
          "postcode",
          "country",
          "comment"
        ].forEach(function(name) {
          if (urlParams.get(name)) params.values[name] = urlParams.get(name);
        });
        */

import { get as getPath } from "@lib/object";

const filter = (query, allowlist = null, prefix = "") => {
  if (!allowlist) return query;
  const r = {};
  Object.keys(query)
    .filter(
      key =>
        key.startsWith(prefix) && allowlist.includes(key.substr(prefix.length))
    )
    .forEach(k => (r[k.substr(prefix.length)] = query[k]));
  return r;
};

const parse = (allowlist, prefix) => {
  const query = new URLSearchParams(document.location.search);
  return filter(Object.fromEntries(query), allowlist, prefix) || {};
};

const step = prefix => {
  const s = parse(["go"], prefix || "proca_");
  return s.go || null;
};

const data = prefix => {
  prefix = prefix || "proca_";
  const allowlist = [
    "amount",
    "paymentMethod",
    "firstname",
    "uuid",
    "lastname",
    "name",
    "email",
    "postcode",
    "address",
    "locality",
    "country",
    "comment",
    "frequency",
    "currency",
    "lang",
  ];
  return parse(allowlist, prefix);
};

const isTest = () => {
  const r = parse(["test"], "proca_");
  return "test" in r;
};

export const get = name => {
  const r = parse([name], "proca_");
  return r[name];
};

const config = prefix => {
  prefix = prefix || "proca_";
  const allowlist = ["comment"];
  return parse(allowlist, prefix);
};

// ga-standard channel a share medium belongs to: email/gmail -> email, copy/native -> share, else social
const shareChannel = medium => {
  const m = (medium || "").toLowerCase();
  if (m === "email" || m === "gmail") return "email";
  if (m === "copy" || m.startsWith("native_")) return "share";
  return "social";
};

const shareChannels = ["social", "email", "share"];

// did the supporter arrive from one of our share links: they always carry the
// proca campaign (unless the campaign owner overrode it) and a channel medium
const isShareLanding = utm =>
  utm.campaign === "proca" && shareChannels.includes(utm.medium);

const socialiseReferrer = (domain, utm) => {
  // this isn't exhaustive, nor meant to be
  if (domain.endsWith("facebook.com")) {
    utm.source = "facebook";
    utm.medium = "social";
    return true;
  }
  if (domain.includes("org.telegram.messenger")) {
    utm.source = "telegram";
    utm.medium = "social";
    return true;
  }

  if (domain === "twitter.com" || domain === "t.co") {
    utm.source = "twitter";
    utm.medium = "social";
    return true;
  }
  if (
    domain === "youtu.be" ||
    domain === "youtube.com" ||
    domain === "www.youtube.com"
  ) {
    utm.source = "youtube";
    utm.medium = "social";
    return true;
  }
  if (
    domain === "www.linkedin.com" ||
    domain === "com.linkedin.android" ||
    domain === "lnkd.in"
  ) {
    utm.source = "linkedin";
    utm.medium = "social";
    return true;
  }
  if (domain === "com.google.android.gm" || domain === "mail.google.com") {
    utm.source = "gmail";
    utm.medium = "email";
    return true;
  }
  if (domain === "www.google.com") {
    utm.source = "google";
    utm.medium = "search";
    return true;
  }
  if (domain === "l.instagram.com") {
    utm.source = "instagram";
    utm.medium = "social";
    return true;
  }
  if (domain === "outlook.live.com") {
    utm.source = "outlook";
    utm.medium = "email";
    return true;
  }

  return false;
};

const utm = (record = true) => {
  const allowlist = ["source", "medium", "campaign", "content"];
  if (record === false) {
    return {};
  }
  const utm = { source: "", medium: "", campaign: "", content: undefined };
  let shortcut = parse(["utm"]).utm;
  if (shortcut) {
    // instead of having utm_xxx, we can have utm=campaign.source.medium
    let [campaign, source, medium, content] = shortcut.split(".");
    if (source === "share") {
      // legacy utm=.share.<platform> had source=share and medium=<platform>
      [campaign, source, medium] = [
        campaign || "proca",
        medium,
        shareChannel(medium),
      ];
    }
    shortcut = { source, medium, campaign, content };
  }

  Object.assign(
    utm,
    shortcut,
    parse(allowlist, "utm_"),
    parse(allowlist, "mtm_")
  );
  //mtm_xx is the matomo convention, it uses the same source/medium axes as utm_*
  if (!utm.source && document.referrer) {
    const u = new URL(document.referrer);

    utm.source = u.hostname;
    utm.medium = "referrer";
    utm.campaign = utm.campaign || u.hostname + u.pathname;
    socialiseReferrer(u.hostname, utm);
  }
  utm.location = document.location.origin + document.location.pathname;
  if (utm.content === undefined) {
    delete utm.content;
  }
  return utm;
};

const create = (base, path, params) => {
  const url = path.startsWith("http") ? new URL(path) : new URL(path, base);
  const search = new URLSearchParams();
  for (const [key, value] in params) {
    search.append(key, value);
  }
  url.search = search;
  return url;
};

// make it easier to display a long url with many params to optionally beak (zero width break between params)
const displayUrl = url => {
  const target = url || window.location.href;
  return target.replace(/([?&])/g, "$1\u200B");
};

// replace {config.a.b}, {get.param} placeholders; {a.b || c.d} picks the first non-empty
// unknown roots ({amount}, {email}, ...) are left alone for the caller to fill in
const tokenize = (str, values = {}) => {
  if (!str) return "";
  return str.replace(/\{([^}]+)\}/g, (match, expr) => {
    const branches = expr.split("||").map(b => b.trim());
    const lookup = branch => {
      const [root, ...path] = branch.split(".");
      if (!path.length || !(root in values)) return undefined;
      return getPath(values[root], path.join("."));
    };
    const value = branches
      .map(lookup)
      .find(v => v !== undefined && v !== null && v !== "");
    if (value !== undefined) return String(value);
    // a known root with no value resolves to empty, an unknown one is kept for the caller
    const known = branches.some(b => {
      const [root, ...path] = b.split(".");
      return path.length && root in values;
    });
    return known ? "" : match;
  });
};

const urlParser = { utm: utm, data: data, config: config };
export {
  utm,
  data,
  step,
  config,
  isTest,
  create,
  parse,
  displayUrl,
  tokenize,
  shareChannel,
  isShareLanding,
};
export default urlParser;
