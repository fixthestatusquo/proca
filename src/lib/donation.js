import { tokenize } from "@lib/urlparser";

const placeholders = [
  "lang",
  "email",
  "lastname",
  "firstname",
  "postcode",
  "locality",
  "country",
  "amount",
  "amountcent",
];

// build the external donation url from config.component.donation.external:
// url + query (string or object), the url's own params win, {} placeholders from config/get/data
const donationUrl = (config, data = {}) => {
  const external = config?.component?.donation?.external;
  if (!external?.url) return "";

  const values = {
    config,
    get: Object.fromEntries(new URLSearchParams(window.location.search)),
  };
  const fill = str =>
    str.replace(/\{([^}]+)\}/g, (match, key) => {
      if (!placeholders.includes(key)) return match;
      let value = data[key];
      if (key === "lang") value = config.lang;
      if (key === "amountcent") value = data.amount ? data.amount * 100 : "";
      return value ? encodeURIComponent(value) : "";
    });

  let target;
  try {
    target = new URL(
      fill(tokenize(external.url, values)),
      window.location.href
    );
  } catch {
    console.error("invalid donation url", external.url);
    return "";
  }
  if (target.protocol !== "https:" && target.protocol !== "http:") {
    console.error("invalid donation protocol", target.protocol);
    return "";
  }

  const query = external.query;
  if (query) {
    const pairs =
      typeof query === "string"
        ? [...new URLSearchParams(query)]
        : Object.entries(query);
    pairs.forEach(([key, value]) => {
      const resolved = fill(tokenize(String(value ?? ""), values));
      if (resolved && !target.searchParams.has(key)) {
        target.searchParams.set(key, resolved);
      }
    });
  }
  return target.toString();
};

export { donationUrl };
export default donationUrl;
