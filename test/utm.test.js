import { utm, isShareLanding } from "@lib/urlparser";

const tracking = search => {
  window.history.replaceState({}, "", search ? `/?${search}` : "/");
  return utm();
};

test("a share link is source=<platform>, medium=share", () => {
  expect(tracking("utm=.facebook.share")).toMatchObject({
    source: "facebook",
    medium: "share",
    campaign: "proca",
  });
});

test("no campaign in the url is filled with proca", () => {
  expect(tracking("utm=.facebook.share")).toMatchObject({ campaign: "proca" });
  expect(tracking("utm_source=facebook&utm_medium=share")).toMatchObject({
    campaign: "proca",
  });
  expect(tracking("utm=.facebook.share&utm_campaign=")).toMatchObject({
    campaign: "proca",
  });
});

test("a campaign in the url is kept", () => {
  expect(tracking("utm=spring.facebook.share")).toMatchObject({
    source: "facebook",
    medium: "share",
    campaign: "spring",
  });
  expect(tracking("utm=.facebook.share&utm_campaign=spring")).toMatchObject({
    campaign: "spring",
  });
});

test("legacy utm=.share.<platform> is read as the new format", () => {
  expect(tracking("utm=.share.facebook")).toMatchObject({
    source: "facebook",
    medium: "share",
    campaign: "proca",
  });
  expect(tracking("utm=.share.Email")).toMatchObject({
    source: "Email",
    medium: "share",
  });
  expect(tracking("utm=.share.copy")).toMatchObject({
    source: "copy",
    medium: "share",
  });
  expect(tracking("utm=.share.native_android")).toMatchObject({
    source: "native_android",
    medium: "share",
  });
});

test("legacy share url keeps a campaign if it has one", () => {
  expect(tracking("utm=spring.share.whatsapp")).toMatchObject({
    source: "whatsapp",
    medium: "share",
    campaign: "spring",
  });
});

test("organic social traffic stays medium=social, without a campaign", () => {
  expect(tracking("utm_source=facebook&utm_medium=social")).toMatchObject({
    source: "facebook",
    medium: "social",
    campaign: "",
  });
});

test("referrer keeps the site as source and the channel as medium", () => {
  Object.defineProperty(document, "referrer", {
    value: "https://www.facebook.com/some/post",
    configurable: true,
  });
  expect(tracking("")).toMatchObject({ source: "facebook", medium: "social" });

  Object.defineProperty(document, "referrer", {
    value: "https://mail.google.com/mail",
    configurable: true,
  });
  expect(tracking("")).toMatchObject({ source: "gmail", medium: "email" });

  // an unknown referrer is not classified further than the channel
  Object.defineProperty(document, "referrer", {
    value: "https://example.org/page",
    configurable: true,
  });
  expect(tracking("")).toMatchObject({
    source: "example.org",
    medium: "referrer",
    campaign: "example.org/page",
  });

  delete document.referrer;
  expect(tracking("")).toMatchObject({ source: "", medium: "" });
});

test("referrer does not clobber a campaign from the url", () => {
  Object.defineProperty(document, "referrer", {
    value: "https://example.org/page",
    configurable: true,
  });
  expect(tracking("utm_campaign=spring")).toMatchObject({
    source: "example.org",
    medium: "referrer",
    campaign: "spring",
  });
  delete document.referrer;
});

test("share landing triggers on medium=share only", () => {
  expect(isShareLanding({ campaign: "proca", medium: "share" })).toBe(true);
  expect(isShareLanding({ campaign: "spring", medium: "share" })).toBe(true);
  expect(isShareLanding({ campaign: "", medium: "share" })).toBe(true);

  // organic or paid social traffic is not a share
  expect(isShareLanding({ campaign: "proca", medium: "social" })).toBe(false);
  expect(isShareLanding({ campaign: "", medium: "social" })).toBe(false);
  expect(isShareLanding({ campaign: "proca", medium: "email" })).toBe(false);
  expect(isShareLanding({ campaign: "proca", medium: "referrer" })).toBe(false);
});

test("a shared link opens the share landing", () => {
  expect(isShareLanding(tracking("utm=.facebook.share"))).toBe(true);
  expect(isShareLanding(tracking("utm=.share.facebook"))).toBe(true);
  expect(isShareLanding(tracking("utm_source=facebook&utm_medium=share"))).toBe(
    true
  );
  expect(isShareLanding(tracking("utm_source=facebook&utm_medium=social"))).toBe(
    false
  );
});
