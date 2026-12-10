# utm tracking parameters

How the widget reads marketing/tracking parameters from the URL, and what it puts
into the URLs it generates (share links, donation redirects).

Code: `src/lib/urlparser.js` (`utm()`, `isShareLanding()`), writer in
`src/components/layout/ShareButtons.js` (`shareUrl()`).

## The convention we follow

Google Analytics / Matomo standard, four axes:

| axis | question | example |
|---|---|---|
| `source` | **where** did they come from (specific site/app) | `facebook`, `newsletter`, `www.example.org` |
| `medium` | **how** (channel category) | `social`, `share`, `email`, `search`, `referrer` |
| `campaign` | **what** | `spring-appeal` |
| `content` | which variant (also used for A/B tests) | `variant-b` |

Note the direction: the specific site is `source`, the category is `medium`. A link
shared to Facebook is `utm_source=facebook&utm_medium=share`, **not**
`utm_source=share&utm_medium=facebook`.

Proca generated the inverted form (source=channel, medium=site) until 1.x. See
[legacy links](#legacy-share-links) for how those are still accepted.

## Why `medium=share` and not `medium=social`

A post-action share to Facebook and someone who just found the page on Facebook
both have `source=facebook`. To keep them apart, everything the widget shares
carries `medium=share`, while organic/paid social traffic keeps the usual
`medium=social`:

| traffic | source | medium | campaign |
|---|---|---|---|
| organic or paid Facebook | `facebook` | `social` | – |
| supporter shared to Facebook | `facebook` | `share` | `proca` |
| supporter emailed the page | `email` | `share` | `proca` |

So one group-by on `(source, medium)` separates the two, and `medium=share`
alone means "arrived through a supporter's share", whichever platform it was.

## The compact `utm=` shortcut

Instead of four parameters you can pass one, with dot-separated positions:

    ?utm=<campaign>.<source>.<medium>[.<content>]

Share links leave the campaign position empty and let `utm()` fill it in, so the
common case is just:

    ?utm=.facebook.share

| url | source | medium | campaign | content |
|---|---|---|---|---|
| `?utm=.facebook.share` | `facebook` | `share` | `proca` (filled in) | – |
| `?utm=spring-appeal.newsletter.share` | `newsletter` | `share` | `spring-appeal` | – |
| `?utm=spring-appeal.twitter.social.variant-b` | `twitter` | `social` | `spring-appeal` | `variant-b` |
| `?utm=.share.facebook` | `facebook` | `share` | `proca` (filled in) | – (legacy) |

Empty positions are fine — keep the dots. The shortcut is shorter, but **not**
understood by GTM/GA/Matomo directly; it only works because the widget parses it
and hands the expanded values to the backend. If the link is also consumed by
another analytics tool, either use the long form or expand it there — see
[Google Analytics and GTM](#google-analytics-and-gtm).

## Precedence

`utm()` merges three sources, later wins:

1. `utm=<campaign>.<source>.<medium>.<content>` shortcut
2. `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`
3. `mtm_source`, `mtm_medium`, `mtm_campaign`, `mtm_content` (Matomo)

So a link can carry the compact shortcut *and* override a single axis the
standard way.

A `medium=share` without a campaign is filled with `campaign=proca` — that marks
traffic that arrived through one of our share links. Any campaign set in the
shortcut or by `utm_campaign`/`mtm_campaign` wins over that default.

If no source is known, the referrer is used, and `location` is the page the
supporter landed on.

## What share links carry

`shareUrl()` builds the link for every share button from the current page URL
(or `config.component.share.url` if set), and strips `#hash`, `doi` and `proca_*`.

| share action | `source` | `medium` |
|---|---|---|
| Facebook, Whatsapp, Telegram, Linkedin, Bluesky, Reddit, Messenger, X | `<ButtonName>` | `share` |
| email (mailto body, Gmail) | `email` | `share` |
| copy link | `copy` | `share` |
| native share (mobile) | `native_ios` / `native_android` | `share` |

The campaign is always left to the reader: `proca` unless the page URL already
carries one.

Two output formats:

- `config.component.share.compact` (default `true`): `?utm=.facebook.share`
- `compact: false`: `utm_source=facebook&utm_medium=share&utm_campaign=proca`

Set `config.component.share.utm: false` to leave the tracking parameters off
entirely. See [config.md](config.md).

Arriving on such a link opens the share landing dialog
(`bespoke/ShareLanding.js`, `isShareLanding()`): the condition is simply
`medium=share`. Organic or paid traffic with `medium=social` does not trigger it.

## Legacy share links

Widget 1.x generated `?utm=.share.<platform>`, i.e. `source=share`,
`medium=<platform>`. Those links are in the wild (shared posts, emails), so the
parser still understands them and converts on read:

| legacy url | source | medium | campaign |
|---|---|---|---|
| `?utm=.share.facebook` | `facebook` | `share` | `proca` |
| `?utm=.share.Email` | `Email` | `share` | `proca` |
| `?utm=.share.copy` | `copy` | `share` | `proca` |
| `?utm=.share.native_ios` | `native_ios` | `share` | `proca` |
| `?utm=spring.share.facebook` | `facebook` | `share` | `spring` |

Rules: the leading `share` is dropped, the platform moves from `medium` to
`source`, `medium` becomes `share`, and the campaign is filled with `proca` only
when empty. Historical attribution therefore keeps working without rewriting the
URLs.

## Referrer classification

When no `source` is present, the referring domain is classified:

| referrer | source | medium |
|---|---|---|
| `*.facebook.com` | `facebook` | `social` |
| `org.telegram.messenger` | `telegram` | `social` |
| `twitter.com`, `t.co` | `twitter` | `social` |
| `youtube.com`, `youtu.be` | `youtube` | `social` |
| `linkedin.com`, `lnkd.in` | `linkedin` | `social` |
| `l.instagram.com` | `instagram` | `social` |
| `mail.google.com`, `com.google.android.gm` | `gmail` | `email` |
| `outlook.live.com` | `outlook` | `email` |
| `www.google.com` | `google` | `search` |
| anything else | `<hostname>` | `referrer` |

The unknown case also sets `campaign=<hostname><pathname>` unless a campaign is
already known.

## Google Analytics and GTM

GA4 and GTM read the campaign from the landing URL when their tag fires, which is
**before** the widget finishes loading (it fetches its config from the API). And a
`utm=.facebook.share` shortcut is not a parameter GA knows anyway. So with the
default compact format, GA sees the visit but attributes no campaign to it.

This only affects GA/GTM. The backend always receives the expanded
`source`/`medium`/`campaign` in the action payload.

Also note that the *action* is reported to GA4 independently: the widget pushes
`{ event: "share", medium: "<platform>", source: "proca" }` onto `dataLayer`, so
"a supporter shared this" is measurable (consent permitting — see
[events.md](events.md)). The gap is only the campaign attribution of the
**recipient** landing on the shared link.

Pick one of the two options below.

### Option A — use the long form for campaigns that need GA

```json
{ "component": { "share": { "compact": false } } }
```

Share links then carry `utm_source=facebook&utm_medium=share&utm_campaign=proca`,
which GA4 parses natively. Nothing else to do. The cost is a longer shared URL,
which is exactly the trade-off `compact` exists for.

The rest of this section is for campaigns that want short links *and* GA
attribution.

### Option B — expand the shortcut in GTM

GTM evaluates variables at tag-fire time, so this works whatever the order the
widget and GA load in. Nothing has to change in the widget.

1. Open the GTM container that loads on the pages embedding the widget
   (Container → Workspace).

2. **Variables → New → Custom JavaScript.** Name it
   `cJS - proca page_location` and paste:

    ```js
    function () {
      var u = new URL(window.location.href);
      var s = u.searchParams.get("utm");
      if (!s) return u.toString();
      var p = s.split(".");
      var campaign = p[0];
      var source = p[1];
      var medium = p[2];
      var content = p[3];
      u.searchParams.delete("utm");
      if (source === "share") {
        // legacy utm=.share.<platform>
        source = p[2];
        medium = "share";
        content = undefined;
      }
      if (!campaign && medium === "share") campaign = "proca";
      [
        ["source", source],
        ["medium", medium],
        ["campaign", campaign],
        ["content", content],
      ].forEach(function (kv) {
        if (kv[1]) u.searchParams.set("utm_" + kv[0], kv[1]);
      });
      return u.toString();
    }
    ```

   Save.

3. Open your **Google tag** (or GA4 Configuration) tag → **Fields to set** →
   **Add row**:

   | Field name      | Value                           |
   | --------------- | ------------------------------- |
   | `page_location` | `{{cJS - proca page_location}}` |

   Save the tag.

4. **Preview** (Tag Assistant) and load a page with `?utm=.facebook.share`. In the
   GA4 tag's request, the `dl` parameter must read
   `...?utm_source=facebook&utm_medium=share&utm_campaign=proca`. GA4's DebugView
   shows the same.

5. **Publish** the container.

6. Verify in GA4 under *Reports → Acquisition → Traffic acquisition*, with
   session source / medium as the dimension. Campaign attribution is fixed at
   **session start**, so test with a fresh session (new private window, or wait
   for the 30 minute timeout).

Caveats:

- If another tag already overrides `page_location`, merge the two rather than
  adding a second override.
- Matomo users: the equivalent is `_paq.push(["setCustomUrl", url])` before the
  first `trackPageView`, or a `mtm_*` rewrite in a Matomo Tag Manager variable.
- Report data only covers visitors whose consent allows the GA tag to fire —
  typically well under half the audience in the EU (see [events.md](events.md)).

### What *not* to do

Sending a synthetic `page_view` after load
(`gtag("event", "page_view", { page_location: ... })`) does get the campaign
parsed, because GA4 derives it from `page_location`. Don't: it inflates
pageviews, distorts bounce/engagement metrics, and may still not move the
session attribution that GA already fixed when the session started.

If what you want is "this supporter shared" inside GA4 rather than campaign
attribution, use the `dataLayer` event the widget already pushes (`event: share`)
and register its parameters as event-scoped custom dimensions — no extra tag
needed, no page-view noise. Remember that in that payload `source` is hardcoded
to `proca` (the widget marker) and the platform arrives as `medium`, so don't
confuse it with the `utm_source` axis.

## Database migration (backend)

The backend stores this in `sources(source, medium, campaign, content)`, unique on
`(source, medium, campaign)`. Rows created before the switch hold the inverted
pair, so historical rows need `source` and `medium` swapped — see
[issue #1979](https://github.com/fixthestatusquo/proca/issues/1979) for the SQL
and the collision check (incoming links already use standard axes, so a blind
swap can collide on the unique index).

That swap lands exactly where it should: `(source=share, medium=facebook)` becomes
`(facebook, share)` — a supporter share — while `(source=social,
medium=facebook)` becomes `(facebook, social)` — organic traffic.

## Known limitations

- `utm_term` and `utm_id` are not read (allowlist in `utm()`), so they are
  dropped. `mtm_kwd` (Matomo keyword) is likewise no longer mapped.
- `gclid`, `fbclid`, `msclkid` are ignored: paid traffic is classified by
  referrer only (`google`/`search`, or the generic hostname rules).
- `medium=share` is not a canonical GA medium, so GA's default channel grouping
  files it under Referral/Unassigned rather than Social. A custom channel
  grouping (`medium matches share`) is needed there, and the compact format needs
  the expansion described in [Google Analytics and GTM](#google-analytics-and-gtm).
- Casing is not normalised: `source` from a share button is `<ButtonName>`
  (`Facebook`) or `email`/`copy`/`native_ios` for the others, while the referrer
  table produces lowercase (`facebook`). Group by `lower(source)` until this is
  cleaned up.
- A/B test variants are written as `utm_content` (`src/components/ABTest.js`) and
  are **not** stripped from share links, so a recipient inherits the sharer's
  variant.
