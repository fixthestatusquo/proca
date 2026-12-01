import { donationUrl } from "@lib/donation";

const build = (external, data = {}, search = "") => {
  window.history.replaceState({}, "", search ? `/?${search}` : "/");
  return donationUrl(
    { lang: "de", component: { donation: { external } }, actionPage: 4771 },
    data
  );
};

test("fills url placeholders from config, get and data", () => {
  const url = build(
    { url: "https://x/d?l={lang}&a={amount}&c={amountcent}&e={email}" },
    { amount: 15, email: "a@b.c" }
  );
  expect(url).toBe("https://x/d?l=de&a=15&c=1500&e=a%40b.c");
});

test("get params win over config, config over empty", () => {
  const external = {
    url: "https://x/d?w={get.promocode || config.actionPage}",
  };
  expect(build(external)).toContain("w=4771");
  expect(build(external, {}, "promocode=P1")).toContain("w=P1");
});

test("query object is merged, the url's own params win", () => {
  const url = build({
    url: "https://x/d?BannerID=fromUrl",
    query: {
      BannerID: "{get.bannerid || config.actionPage}",
      werbecode: "{config.actionPage}",
      empty: "{get.nothing}",
    },
  });
  expect(url).toContain("BannerID=fromUrl");
  expect(url).toContain("werbecode=4771");
  expect(url).not.toContain("empty=");
  expect(url).not.toContain("{");
});

test("query string is merged too", () => {
  const url = build({
    url: "https://x/d",
    query: "werbecode={config.actionPage}&proca_confirm={get.proca_confirm}",
  });
  expect(url).toBe("https://x/d?werbecode=4771");
});

test("no external url means no url", () => {
  expect(donationUrl({ component: {} })).toBe("");
});

test("invalid protocol is rejected", () => {
  expect(build({ url: "javascript:alert(1)" })).toBe("");
});

test("data values cannot inject extra params", () => {
  const url = build(
    { url: "https://x/d?n={lastname}&a={amount}" },
    { lastname: "x&y=evil", amount: 15 }
  );
  expect(url).toBe("https://x/d?n=x%26y%3Devil&a=15");
});
