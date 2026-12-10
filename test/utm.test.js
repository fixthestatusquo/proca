import { utm, shareChannel, isShareLanding } from "@lib/urlparser";

const tracking = search => {
  window.history.replaceState({}, "", search ? `/?${search}` : "/");
  return utm();
};

test("share medium maps to a ga-standard channel", () => {
  expect(shareChannel("Facebook")).toBe("social");
  expect(shareChannel("gmail")).toBe("email");
  expect(shareChannel("Email")).toBe("email");
  expect(shareChannel("copy")).toBe("share");
  expect(shareChannel("native_ios")).toBe("share");
  expect(shareChannel(undefined)).toBe("social");
});

test("compact share url is source=<platform>, medium=<channel>", () => {
  expect(tracking("utm=proca.facebook.social")).toMatchObject({
    source: "facebook",
    medium: "social",
    campaign: "proca",
  });
});

test("legacy utm=.share.<platform> is read as the new format", () => {
  expect(tracking("utm=.share.facebook")).toMatchObject({
    source: "facebook",
    medium: "social",
    campaign: "proca",
  });
});

test("legacy share url keeps a campaign if it has one", () => {
  expect(tracking("utm=spring.share.whatsapp")).toMatchObject({
    source: "whatsapp",
    medium: "social",
    campaign: "spring",
  });
});

test("legacy share url maps non social media", () => {
  expect(tracking("utm=.share.email")).toMatchObject({
    source: "email",
    medium: "email",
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

test("utm_campaign in the url wins over the legacy campaign", () => {
  expect(tracking("utm=.share.facebook&utm_campaign=spring")).toMatchObject({
    source: "facebook",
    medium: "social",
    campaign: "spring",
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

test("share landing needs campaign=proca and a channel medium", () => {
  expect(isShareLanding({ campaign: "proca", medium: "social" })).toBe(true);
  expect(isShareLanding({ campaign: "proca", medium: "email" })).toBe(true);
  expect(isShareLanding({ campaign: "proca", medium: "share" })).toBe(true);

  // a third party utm_medium=social link is not one of our shares
  expect(isShareLanding({ campaign: "spring", medium: "social" })).toBe(false);
  expect(isShareLanding({ campaign: "", medium: "social" })).toBe(false);
  expect(isShareLanding({ campaign: "proca", medium: "referrer" })).toBe(
    false
  );
  expect(isShareLanding({ campaign: "proca", medium: "search" })).toBe(false);
});

test("a shared link opens the share landing", () => {
  expect(isShareLanding(tracking("utm=proca.facebook.social"))).toBe(true);
  expect(isShareLanding(tracking("utm=.share.facebook"))).toBe(true);
  expect(isShareLanding(tracking("utm=spring.facebook.social"))).toBe(false);
  expect(isShareLanding(tracking("utm_source=facebook&utm_medium=social"))).toBe(
    false
  );
});
