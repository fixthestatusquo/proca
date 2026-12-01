import { tokenize } from "@lib/urlparser";

test("tokenize resolves config and get placeholders", () => {
  const values = { config: { sync: { bannerId: "2602" } }, get: { utm_content: "abc" } };
  expect(
    tokenize("https://x?b={config.sync.bannerId}&u={get.utm_content}", values)
  ).toBe("https://x?b=2602&u=abc");
});

test("tokenize keeps placeholders it does not know", () => {
  expect(tokenize("https://x?e={email}&a={amount}", {})).toBe(
    "https://x?e={email}&a={amount}"
  );
});

test("tokenize get param wins over config, config over empty", () => {
  const values = {
    config: { component: { sync: { promoCode: { default: "408140" } } } },
    get: {},
  };
  const template =
    "https://x?w={get.promocode || config.component.sync.promoCode.default}";
  expect(tokenize(template, values)).toBe("https://x?w=408140");
  expect(
    tokenize(template, { ...values, get: { promocode: "999999" } })
  ).toBe("https://x?w=999999");
});

test("tokenize drops a known placeholder with no value", () => {
  expect(tokenize("https://x?w={get.promocode}", { get: {} })).toBe(
    "https://x?w="
  );
});
