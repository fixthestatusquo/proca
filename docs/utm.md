# utm tracking parameters

How the widget reads marketing/tracking parameters from the URL, and what it puts
into the URLs it generates (share links, donation redirects).

Code: `src/lib/urlparser.js` (`utm()`), writer in `src/components/layout/ShareButtons.js` (`shareUrl()`).

## The convention we follow

Google Analytics / Matomo standard, four axes:

| axis | question | example |
|---|---|---|
| `source` | **where** did they come from (specific site/app) | `facebook`, `newsletter`, `www.example.org` |
| `medium` | **how** (channel category) | `social`, `email`, `search`, `referrer`, `share` |
| `campaign` | **what** | `spring-appeal` |
| `content` | which variant (also used for A/B tests) | `variant-b` |

Note the direction: the specific site is `source`, the category is `medium`. A link
shared to Facebook is `utm_source=facebook&utm_medium=social`, **not**
`utm_source=social&utm_medium=facebook`.

Proca generated the inverted form (source=channel, medium=site) until 1.x. See
[legacy links](#legacy-share-links) for how those are still accepted.

## The compact `utm=` shortcut

Instead of four parameters you can pass one, with dot-separated positions:

    ?utm=<campaign>.<source>.<medium>[.<content>]

Examples:

| url | source | medium | campaign | content |
|---|---|---|---|---|
| `?utm=proca.facebook.social` | `facebook` | `social` | `proca` | – |
| `?utm=spring-appeal.newsletter.email` | `newsletter` | `email` | `spring-appeal` | – |
| `?utm=proca.twitter.social.variant-b` | `twitter` | `social` | `proca` | `variant-b` |
| `?utm=.share.facebook` | `facebook` | `social` | `proca` | – (legacy, see below) |

Positions may be empty — keep the dots. It is shorter, but **not** understood by
GTM/GA/Matomo directly; it only works because the widget parses it and hands the
expanded values to the backend. Use the long form if the link is also consumed by
another analytics tool.

## Precedence

`utm()` merges three sources, later wins:

1. `utm=<campaign>.<source>.<medium>.<content>` shortcut
2. `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`
3. `mtm_source`, `mtm_medium`, `mtm_campaign`, `mtm_content` (Matomo)

So a link can carry the compact shortcut *and* override any single axis the
standard way. A campaign set elsewhere (`utm_campaign=…`) therefore always wins
over the default below.

If no source is known, the referrer is used, and `location` is the page the
supporter landed on.

## What share links carry

`shareUrl()` builds the link for every share button from the current page URL
(or `config.component.share.url` if set), and strips `#hash`, `doi` and `proca_*`.

| share action | `source` | `medium` | campaign |
|---|---|---|---|
| Facebook | `Facebook` | `social` | `proca` |
| Whatsapp, Telegram, Linkedin, Bluesky, Reddit, Messenger | `<ButtonName>` | `social` | `proca` |
| X/Twitter | `Twitter` | `social` | `proca` |
| email (mailto body, Gmail) | `email` | `email` | `proca` |
| copy link | `copy` | `share` | `proca` |
| native share (mobile) | `native_ios` / `native_android` | `share` | `proca` |

The platform-to-channel mapping lives in `shareChannel()` in `src/lib/urlparser.js`.

Two output formats:

- `config.component.share.compact` (default `true`): `?utm=proca.<source>.<medium>`
- `compact: false`: `utm_source=<source>&utm_medium=<medium>&utm_campaign=proca`

Set `config.component.share.utm: false` to leave the tracking parameters off
entirely. See [config.md](config.md).

`campaign=proca` is a default, not a target — if you want shares attributed to a
specific campaign, put `utm_campaign=<your-campaign>` in the URL people land on.

Arriving on such a link opens the share landing dialog (`bespoke/ShareLanding.js`,
`isShareLanding()`): the condition is `campaign=proca` **and** `medium` one of
`social` / `email` / `share`. Overriding the campaign therefore also stops the
dialog from triggering, and a third-party `utm_medium=social` link no longer
qualifies.

## Legacy share links

Widget 1.x generated `?utm=.share.<platform>`, i.e. `source=share`,
`medium=<platform>`. Those links are in the wild (shared posts, emails), so the
parser still understands them and converts on read:

| legacy url | reads as | source | medium | campaign |
|---|---|---|---|---|
| `?utm=.share.facebook` | `?utm=proca.facebook.social` | `facebook` | `social` | `proca` |
| `?utm=.share.Email` | `?utm=proca.Email.email` | `Email` | `email` | `proca` |
| `?utm=.share.gmail` | `?utm=proca.gmail.email` | `gmail` | `email` | `proca` |
| `?utm=.share.copy` | `?utm=proca.copy.share` | `copy` | `share` | `proca` |
| `?utm=.share.native_ios` | `?utm=proca.native_ios.share` | `native_ios` | `share` | `proca` |
| `?utm=spring.share.facebook` | keeps its campaign | `facebook` | `social` | `spring` |

Rules:

- the leading `share` is dropped, the platform moves from `medium` to `source`
- the new `medium` is the channel: `social` (default), `email`, or `share` for
  copy/native
- `campaign` is filled with `proca` **only if empty** — a campaign in the
  shortcut, or `utm_campaign`/`mtm_campaign` in the same URL, is kept

Anything else that used to be read from these links is unchanged, so historical
attribution keeps working without rewriting the URLs.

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

## Database migration (backend)

The backend stores this in `sources(source, medium, campaign, content)`, unique on
`(source, medium, campaign)`. Rows created before the switch hold the inverted
pair, so historical rows need `source` and `medium` swapped — see
[issue #1979](https://github.com/fixthestatusquo/proca/issues/1979) for the SQL
and the collision check (incoming links already use standard axes, so a blind
swap can collide on the unique index).

## Known limitations

- `utm_term` and `utm_id` are not read (allowlist in `utm()`), so they are
  dropped. `mtm_kwd` (Matomo keyword) is likewise no longer mapped.
- `gclid`, `fbclid`, `msclkid` are ignored: paid traffic is classified by
  referrer only (`google`/`search`, or the generic hostname rules).
- Casing is not normalised: `medium` from a share button is `<ButtonName>`
  (`Facebook`), the referrer table and `shareChannel()` produce lowercase
  (`facebook`). Group by `lower(source)` until this is cleaned up.
- A/B test variants are written as `utm_content` (`src/components/ABTest.js`) and
  are **not** stripped from share links, so a recipient inherits the sharer's
  variant.
