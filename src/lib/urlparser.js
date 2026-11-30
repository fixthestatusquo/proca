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

const socialiseReferrer = (domain, utm) => {
  // this isn't exhaustive, nor meant to be
  if (domain.endsWith("facebook.com")) {
    utm.source = "social";
    utm.medium = "facebook";
    return true;
  }
  if (domain.includes("org.telegram.messenger")) {
    utm.source = "social";
    utm.medium = "telegram";
    return true;
  }

  if (domain === "twitter.com" || domain === "t.co") {
    utm.source = "social";
    utm.medium = "twitter";
    return true;
  }
  if (
    domain === "youtu.be" ||
    domain === "youtube.com" ||
    domain === "www.youtube.com"
  ) {
    utm.source = "social";
    utm.medium = "youtube";
    return true;
  }
  if (
    domain === "www.linkedin.com" ||
    domain === "com.linkedin.android" ||
    domain === "lnkd.in"
  ) {
    utm.source = "social";
    utm.medium = "linkedin";
    return true;
  }
  if (domain === "com.google.android.gm" || domain === "mail.google.com") {
    utm.source = "email";
    utm.medium = "gmail";
    return true;
  }
  if (domain === "www.google.com") {
    utm.source = "search";
    utm.medium = "google";
    return true;
  }
  if (domain === "l.instagram.com") {
    utm.source = "social";
    utm.medium = "instagram";
    return true;
  }
  if (domain === "outlook.live.com") {
    utm.source = "email";
    utm.medium = "outlook";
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
    const [campaign, source, medium, content] = shortcut.split(".");
    shortcut = { source, medium, campaign, content };
  }

  Object.assign(
    utm,
    shortcut,
    parse(allowlist, "utm_"),
    parse(allowlist, "mtm_")
  );
  //mtm_xx is the matomo convention
  if (!utm.source && utm.campaign) {
    // some users have (campaign, kwd) instead of (source, campaign)
    const kwd = parse(["mtm_kwd"]).mtm_kwd;
    if (kwd) {
      utm.source = utm.campaign;
      utm.campaign = kwd;
    }
  }
  if (!utm.source && document.referrer) {
    const u = new URL(document.referrer);

    utm.source = "referrer";
    utm.medium = u.hostname;
    utm.campaign = u.hostname + u.pathname;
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
export { utm, data, step, config, isTest, create, parse, displayUrl, tokenize };
export default urlParser;
