# Configuration options

The configuration options are set in a json attribute on the actionPage, and then stored into config/{actionpageid}.json

For the rest of the document, we are using 42 as the action page id, obviously replace with the real id of your widget.

## having multiple servers/config folders

you might need to switch between multiple servers (eg staging and production). Each of the yarn commands can be prefaced by PROCA_ENV=[staging|production|whatever] to specify the environment to us
each of the ENV (eg staging) is set into a .env.staging and should contain

    REACT_APP_API_URL='https://staging.url/api' # default https://api.proca.app/api
    REACT_APP_CONFIG_FOLDER='config.staging' # default config
    AUTH_USER=your_auth
    AUTH_PASSWORD=your_secret

## working with the configuration

pulls the configuration as stored on the proca server

    yarn pull 42

edit the configuration (file config/42.json)

to check the configuration, run a local copy of the widget

    yarn start 42

once you are happy with the setting, save it back to the server

    yarn push 42

and build the widget

    yarn build 42

You can edit them, run

## ways of changing the configuration

### using the UI

for the "simpler" changes, use the admin interface at dash.proca.app (for the hosted version)

### changing the configuration file

the main way of changing the configuration is changing the json configuration into the config folder and building the widget

### in javascript

_check the [documentation on the widget too](./widget.md)_

if present on the page, the function procaReady () is called during the initialization of the widget.

Putting calls to change the layout there is best because it prevents the widget to be displayed with the old layout first and then with the one you want.

    function procaReady () {
      proca.set("layout", "primaryColor",'#cafebebe')
      proca.set("layout","variant", 'filled') // one of ["standard", "filled", "outlined"]
      proca.set("layout","theme","light") // one of ["dark","light"]);
    }

### in html

some things like the button text or the share messages can be set in the html

you need to put two classes "proca-text" (to tell proca it contains a text you want to use). _tip: all these will be hidden after the widget loads_

and the name of the element you want to override

sign-now,register,share_title,share_intro,consent_intro,consent_opt-in,consent_opt-in,email_subject,email_body,twitter_actionText,
share,share-twitter,share-whatsapp,share-subject,share-body,dialog-title

so for instance, if you want to change the share message on whatsapp:

    <span class='proca-text share-whatsapp'>Hey, I signed this petition and I thought you would be interested to sign it too!</span>

### via the url get params

# Other

## proca_init

## messages

# configuration file main sections

## journey

Each step of the widget. they are matching a react component into src/components, for instance

- Petition -> src/components/Petition.js
- Share -> src/components/Share.js

you can (from outside of the widget), jump to the next step with

    proca.go()

or to any step with

    proca.go("Petition")

it can also be set from the url as a get param ?proca_go=Petition

### Redirection

To redirect to some URL after submitting:

- "Redirect" in journey
- `config.component.redirect.url: "whateverURL"`

## test

if true (or set from the url as a get param ?proca_test)

- `true`: set by the action page itself, while it isn't live yet
- `"forced"`: set by `?proca_test` on an action page that is already live

Both values behave the same way:

- display a message snackbar "test" (only `true` adds a "go live" link to it)
- store the actions as "test" instead of the normal "petition" or "register" or "donate"
- use the test config when relevant (eg for the payment providers)

## layout

- `primaryColor: #rgb`. It will set the color for the buttons, progress bar and wherever material-ui is using the primary color ;)
- `secondaryColor`. Not sure how it works/where it is used, never changed the default
- `theme: "standard", "filled", "outlined"`. Check the material-ui doc for examples
- `template: "eci.html"`. It's for the "demo" page, it takes as a template the file public/{HtmlTemplate}.html

# component

This is the big chunk of the configuration options for each component.

most components are using the hook useCampaignConfig to read that config and adjust their behaviour accordingly.

_Tip: When developing, always have a sensible default behaviour even if the specific config.component isn't set. if you add a new feature, by default, the component should work as before (backward compatibility) until you enable the new feature into the config file_

## Widget

the main behaviour

- `config.component.widget.fab: boolean`. If true, a floating action button is displayed when form is not. It is available for all screen sizes. It is true by default.
- `config.component.widget.mobileVersion: boolean`. If true, a floating action button is displayed when form is not. It is available for all screen sizes. (It has nothing to do with mobile version anymore).
  Deprecated: Activates a mobile layout version - if true, a floating action button is displayed instead of the normal widget on mobile screens only, and the widget steps are displayed (after the click) on full screen.
- `config.component.widget?.autoStart: boolean`. default true. used to not automatically display the widget. see portal Clickify below
- `config.component.widget.forceWidth: number`. by default, the width of the widget is the width available on the page (reactive). Can be used to force a width, for instance to embed into broken or weird html pages ;)
- `config.component.widget.delay": number`. delay creating the widget by number milliseconds, mostly to let crappy javascript into the page do their mess before the widget is displayed

## Register

Register is the main form used to collect personal data and consent.

- validateEmail: (default:true) do not use the micro-service that validates that the domain is valid and able to receive emails. Will increase number of invalid emails if false
- tracking: (default: true) do not register the utm parameters or the (anonymised) location. Might decrease security if false
- remember (boolean), if true, save the userid and firstname into a cookie, so next time they take an action, they do not have to fill the form

### Field (config.component.register.field)

most fields can either be displayed or hidden, most fields can either be required or not. First name and emails are always displayed AND required

- `config.component.register.field.organisation`. do we collect the organisation details (with prefill options using twitter)
- `config.component.register.field.lastname: {required:boolean}`
- `config.component.register.field.postcode: boolean` (show/hide) or {required:boolean}
- `config.component.register.field.country: boolean` (show/hide) or {required:boolean}
- `config.component.register.field.comment: boolean` (show/hide) or {required:boolean}
- `config.component.register.field.phone: boolean` (show/hide)
- `config.component.register.field.gender: boolean` (show/hide), false by default

To add helper text for the comment (for example: "Your message may be used..."):
`locales.common.help.comment: "Your message may be used..."`

### Filter comments

`config.component.wall.comments.filter: FILTER_NAME`
FILTER_NAME is column in Supabase and it is filtered if FILTER_NAME === true

## Counter

To show:
`config.component.counter: true`

To hide if support count lower than some number:
`config.component.counter.min: number`

To customize steps:
The counter will automatically calculate next goals so that goal always escapes the current number (keeps being motivating but is not reached). You can set the goal "steps" - successive signature counts to reach by setting an array `config.component.counter.steps`. Set to single value (`[1000]`) to fix the goal at 1000.

To put custom counter:
`config.component.counter.url: some_url_on_static`

To use a fixed number instead of fetching the count (eg. final total of a closed campaign):
`config.component.counter.total: 1254722`

Counter is always shown in test mode!

To have counter at the same page as the widget
Add to `config.portal`
`{
"component": "Counter",
"selector": ".proca-counter"
}`

and embed with `<span class="proca-counter">⏳</span>`

To have only counter at the page
Add to `config.portal`
`{
"component": "Counter",
"selector": ".proca-counter"
}`
and put only `Counter` step in the `journey`

## Markdown

A step with customizable text and button.
For text:
`"component": {
    "markdown": {
        "text": "campaign:thankspage.text",
        "title": "campaign:thankspage.title",
        "next": false
      }
}`
Next button is shown unless `config.component.markdown.next: false`

## Country

- `config.component.country`. 2 char iso code (default country), or boolean (disable/enable ip geolooup)
- `config.component.country.other` (boolean) add an "other" option on the drop down (it always add the country of the ip address of the visitor)

## Zip lookup

Set country to `XX`, `register.field.country: false` and `register.field.locality: true`. Technically, you can have both the country and locality, but works better if the country is outside of the form, for instance for mail2target a actions

Country covered so far (and postcode length):

AT: 4,
BE: 4,
CH: 4,
DE: 5,
FR: 5,
IT: 5,
PL: 5,
CA: 5,
DK: 4,
NL: 4

## Consent

to collect the consent of being contacted

- `config.component.consent.implicit: boolean or "opt-in"`. default false. Besides when using it as a registration form, very few GDPR valid reasons to have implicit consent. Don't use it until you really know what you're doing
- `config.component.consent.privacyPolicy`. **very important**: the privacy policy of the organization embedding the widget. It's taken automatically from the org.config privacy policy if set
- `config.component.consent.split`. if the widget is for a partner, is the consent split (would you like to be contacted by 1) opt-in partner 2) opt-in partner+lead 3) opt-out
- `confirm.component.consent.confirmProcessing`. Add radio buttons (required) with the text of the consent processing.

### consent visual

`config.component.consent.implicit: true` and `confirm.component.consent.confirmProcessing: true` - adds a checkbox.
`config.component.implicit: "opt-in" - adds a line 'Submit this form to receive emails from {{org}}'
`config.component.consent.confirm === false`- removes "Are you sure" question.`config.component.consent.benefit === false` - removes "Are you sure" when picture not added.

if the consent is set to "implicit" on campaign level, to put back radio buttons on specific widget use `consent.implicit : null` in widget config.

### Email (config.component.consent.email)

- `config.component.consent.email.confirmOptIn: boolean` If mail confirmation after form opt-in needed, it adds snackbar with "check email" message.
- `config.component.consent.email.confirmAction: boolean` If mail needs to be verified before action is accepted, it adds snackbar with "check email" message.

- `config.component.email.sample: number` and `config.component.email.filter` limit the targets displayed, see "Target filters" under "Email".

## Twitter (config.component.twitter)

- actionUrl: false if we add the url of the action page (at the end of where the {url} token is set

## Share

- `config.component.share.utm: boolean`. Are we adding the utm tracking codes to the shared url? (true by default)
- config.component?.share?.compact: have a shorter form utm=campaign.source.medium (not compatible with GTM, but shorter), see [utm.md](utm.md)
- `config.component.share.url: string`. Share this url instead of the page embedding the widget
- `config.component.share.anonymous: boolean`. Are we linking the share actions to the supporter or not? are we adding the utm tracking codes to the shared url?
- `config.component.share.top: boolean`. Are the share button above or below image+text shared (taken from meta data)
- `config.component.share.email: boolean`. Enable the share by email. Brocken now (on some config)
- `config.component.share.reddit: boolean`: Enable share on reddit

#### To add Twitter to a Share step

- `config.component.share.twitter: true`

## Change Register button label

- `config.component.register.button: 'whateverLabel'`

## Change the order of steps (start with email)

- `component.eci.starts: step ("email")`

## Close the campaign

- `"portal": ["layout/ClosedNotice"]`
- `component.register.disabled: true`
- `component.widget.closed: true`
- `component.counter.total: 1254722` (optional) freeze the counter at this final number

## Donate

The Donate steps are configured under the `config.component.donation` key.

## Email

- server: boolean sending from the server or client
- bcc: if sent from client, add a bcc
- bccOptout: if false, do not bcc if optout

### Field (config.component.email.field)

- `config.component.email.field.message.disabled: boolean`. Add (non)editable message field.

### Gender

`<Select name="gender" locale="campaign:profile.gender" />`
in campaign config
`profile.gender: {"F":"Female","M":"Male","":"Other/prefer not say"}`
or `"gender": "Female\nMale\nOther"`
or `"gender": "F|Female\nM|Male"`

### Replace URL (for prefilled widgets)

config.component.email.replace = {
"https://example.org/campaign":"https://example.org/campaign?proca_uuid={{target.externalId}}"
}

### Target filters

Filters decide which targets (from the published target list) the supporter sees and emails. Without any filter, everyone on the list is shown and emailed.

Add a filter by importing it: `config.import: ["filter/Name"]`. Filters can be combined, a target needs to pass all of them. Most filters add their own field (postcode, country, dropdown…) above the list of targets.

Available filters: `Country`, `Postcode`, `Geo`, `Area`, `Constituency`, `Random`, `Fallback`, `Multilingual`, `Language`, `Party`.

`Random` and `Multilingual` still need their name in `config.component.email.filter` as well (eg. `"filter": ["random"]`), otherwise they do nothing.

Related options:

- `config.component.email.selectable: boolean` — the supporter ticks which of the shown targets they want to email (needed for `Party` and to pick between several `Geo` targets). Without it, every shown target is emailed.
- `config.component.email.sample: number` — how many targets `random` (and `fallbackRandom`) pick.
- `config.component.email.showTo: boolean` — show the list of targets (default true).

#### Country

`import: ["filter/Country"]`

Shows the targets of the supporter's country (`country` field of the target). The country is taken from the visitor's IP and can be changed in a dropdown.

- with no country selected, all the targets are shown.
- **fixed country**: with `component.country: "DE"`, the dropdown is hidden and only DE targets are shown.
- all the country logic is here: the other filters (eg. `Party`) only see the targets of the selected country.

#### Postcode

`import: ["filter/Postcode"]`

Adds a postcode field (with lookup, see "Zip lookup"). The postcode is turned into an area or constituency, and only the targets with that `area` or `constituency` are shown. The list is empty until a postcode is entered. An error is shown if nobody covers that area.

#### Geo (nearest targets)

`import: ["filter/Geo"]`

Adds a postcode field, finds its location and shows the **nearest target**, ticked by default. Use it for anything with a physical location: shops, offices, local representatives…

- `component.geo.toleranceKm: number` — also show the targets that are at most this many km further than the nearest one.
- `component.geo.tolerancePercent: number` — same, as a % of the distance to the nearest one. The larger of the two is used.
- with a tolerance, set `email.selectable: true` so the supporter can tick the other nearby targets (only the nearest is ticked).
- the list is empty until a postcode is entered.

Example (email the nearest shop, or several if they are within 20 km):

```json
"component": {
  "geo": { "toleranceKm": 20, "tolerancePercent": 15 },
  "email": { "selectable": true }
},
"import": ["filter/Geo"]
```

#### Area

`import: ["filter/Area"]`

Adds a postcode field and shows the targets whose `area` matches the area of the postcode. Prefer `Postcode` above, which also handles constituencies.

#### Constituency

`import: ["filter/Constituency"]`

Adds a dropdown with all the constituencies found in the target list (of the selected country, if there is one). The supporter picks one and sees only its targets.

#### Random

`import: ["filter/Random"]` and `email.filter: ["random"]` (both needed)

Picks `email.sample` targets at random (1 by default) among those left by the other filters. Useful to spread the emails over a long list.

```json
"import": ["filter/Random"],
"component": { "email": { "filter": ["random"], "sample": 3 } }
```

#### Fallback

`import: ["filter/Fallback"]`

What to show when the other filters leave nobody. Set one of these options:

- `email.fallbackArea: true` — if nobody matches the constituency, show everyone in the same area.
- `email.fallbackArea: "FR"` — if nobody matches, show the targets of that country.
- `email.fallbackRandom: number` — if nobody matches, pick this many targets at random from the whole list.
- targets with `fallback: true` — if nobody matches the constituency, show those targets.

#### Multilingual

`import: ["filter/Country", "filter/Multilingual"]` and `email.filter: ["multilingual"]` (both needed)

For countries with several languages (BE, CH…). Only shows the targets that speak the language of the widget (their `locale`; targets without a locale are always shown). When the selected country has a single language, the letter switches to it (eg. an English widget switches to `de_AT` when Austria is selected). It doesn't switch if the widget is already in that language: a `de` widget stays `de` for Austria.

#### Language

`import: ["filter/Language"]`

Adds a language dropdown (options from `campaign:languages`). The supporter picks a language: only the targets with that `locale` are shown, and the letter switches to that language.

#### Party

`import: ["filter/Party"]` — needs `email.selectable: true`.

Shows one chip per party (the `description` of the targets). Clicking a chip ticks all its targets and narrows the list to that party (plus any other ticked target); clicking again unticks them.

It only deals with parties, never with the country:

- **with `filter/Country`** (MEPs): the chips are the parties of the selected country. Changing the country switches the chips off.
- **without it**: one chip per `description` across all the targets.

#### Examples

- **email your MEPs**: `import: ["filter/Country"]`; add `"filter/Party"` and `email.selectable: true` to let supporters pick by party.
- **email your local representative**: `import: ["filter/Postcode", "filter/Fallback"]`, targets with `area`/`constituency`, and `email.fallbackArea: true`.
- **email the nearest shop/office**: `import: ["filter/Geo"]`, targets with `geo`.
- **spread emails over a long list**: `import: ["filter/Random"]`, `email.filter: ["random"]`, `email.sample: 1`.

### `currency`: dict

Configure the currency.

    "currency": {
      "code": "EUR",
      "symbol": "€"
    }

### `frequency.options`: [ 'monthly', 'oneoff' ]

### `frequency.default`: str

The donation form can present multiple options for recurring or one-off donations. The 'frequency' section configures what options are shown. For each frequency, there are other configuration keys used to control how they are displayed. For example, if "monthly" is in frequency.options, amount.monthly should be set to a list of amounts to display when "monthly" is selected.

`options` lists which frequencies to present as buttons on the form. The options `monthly`, `oneoff` are tested, `weekly` and `annually` are partly implemented but need translations and testing.

    "frequency": {
        "options": [ 'monthly' ]           // all donations are monthly recurring
        "options": [ 'monthly', 'oneoff' ] // show a choice between monthly and oneoff
    }

Use `default` to set which frequency to preselect.

### `average`: dict

If average is defined for a frequency, the form will display a message like "The average donation is X". You can change the message in the translation files.

    "average": {
        "monthly": 4.50,
        "oneoff": 10.00
    }

### `amount`: dict

Sets the amounts to display for each frequency. If `default` is set, it will be preselected.

    "amount": {
        "oneoff": [ 3, 5, 10, 25, 50, 100, 200 ],
        "monthly": [ 5, 7, 8, 9, 10, 11 ],
        "default": 5
    }

### `paypal`: dict

if not set, paypal isn't offered a payment option

Configures the PayPal button. See the [PayPal documentation](https://developer.paypal.com/docs/api-basics/manage-apps/#create-or-edit-sandbox-and-live-apps) for how to get the `clientId`.

The `planId` is used to create [subscriptions](https://developer.paypal.com/docs/subscriptions/). See the [documentation](https://www.paypal.com/us/brc/article/setting-up-recurring-payments-for-business) for instructions on creating a plan.

Create a subscription plan with:

- Plan type: Quantity pricing
- Price per item: 0,01 EUR
- Billing cycle: Every 1 month
- Number of billing cycles: Unlimited

Example:

    "paypal": {
        "clientId": "xxxxxxxxxxxxxxxxxxxxxxxxxxxx",
        "planId": "P-XYZ"
    }

### `stripe`: dict

Configures Stripe for card donations. See the Stripe documentation for getting the [publishable API key](https://stripe.com/docs/keys). Subscriptions rely on a Product - see the documentation for [creating a product](https://stripe.com/docs/billing/prices-guide#manage-products).
if you want, set up the testKey too, which will be used if the widget is in test mode (?proca_test is true)

Create the Product with a 1 € / month price.

Example:

    "stripe": {
        "productId": "prod_xyz",
        "publishableKey": "pk_xyx"
        "testKey": "pk_test_xyx"
    }

### `sepa`: dict

The SEPA handler does nothing. The SEPA details are sent to the AMQP server - that's all. The `sepa` key lets you enable the SEPA payment method.

Example:

    "sepa": {
        "enabled": true
    }

### `useTitle`: bool

If true the donation form will display a "title" above the form. The default is "I'm donating {{amount}} {{frequency}}" and can be updated using translations. The `average` phrase will only be displayed if useTitle is true.

    "useTitle": true

### `title`: str

Set a title to display when no amount is selected.

# portal

This allows the widget to interact with other elements on the page (beside the "main" widget)

display the number of signatures on the page into the dom class="proca-counter"

    {
      "component": "Counter",
      "selector": ".proca-counter"
    }

display the title of the campaign into the dom class="eci-title"

    {
      "component": "T",
      "message": "campaign:name",
      "selector": ".eci-title"
    },

start the widget journey when clicking on a link "#proca-dialog" (or with class .proca-button)

"Clickify"

this is used to have the widget activated on a button (the widget first step is a dialog and doesn't start automatically)

## locales

allows overwriting any of the standard text. It can also be used with the "T" component in portals above to automatically display the text of the petition (used to put the official text of the ECI for instance)

## grep config.component

you can probably safely ignore that

components/Widget.js:58: if (config.component.widget?.mobileVersion === false) isMobile = false;
components/Widget.js:131: if (config.component.widget?.autoStart === false) return setCurrent(null);
components/Widget.js:220: if (config.component.widget?.autoStart !== false) {
components/Widget.js:237: width={isMobile || config.component.widget?.forceWidth ? 0 : null}
components/Iframe.js:16: let url = config.component.iframe.url;
components/Iframe.js:24: if (config.component.iframe.hash)
components/Iframe.js:25: url = url + "#" + config.component.iframe.hash;
components/Iframe.js:39: config.component.iframe.successMessage &&
components/Iframe.js:40: event.data === config.component.iframe.successMessage
components/Iframe.js:46: }, [done, config.component.iframe.successMessage, iframeOrigin]);
components/Iframe.js:50: width={config.component.iframe.width}
components/Iframe.js:51: height={config.component.iframe.height}
components/Register.js:93: if (config.component.consent?.implicit) data.privacy = "opt-in";
components/Register.js:98: : config.component?.register?.actionType || "register",
components/Register.js:124: if (!config.component.share?.anonymous) {
components/Register.js:192: const ConsentBlock = config.component.consent?.implicit
components/Register.js:209: {config.component?.register?.field.organisation && (
components/Register.js:242: {config.component?.register?.field?.postcode !== false && (
components/Register.js:250: config.component?.register?.field?.postcode?.required
components/Register.js:255: {config.component?.register?.field?.country !== false && (
components/Register.js:260: {config.component?.register?.field?.phone === true && (
components/Register.js:265: {config.component?.register?.field?.comment !== false && (
components/Register.js:300: t(config.component.register?.button || "register")}
components/Register.js:302: {config.component.register?.next && (
components/Ep.js:70: const committee = config.component.Ep.filter.committee;
components/Ep.js:88: if (config.component?.twitter?.listUrl)
components/Ep.js:89: fetchData(config.component.twitter.listUrl);
components/Ep.js:91: }, [config.component, config, setAllProfiles]);
components/Consent.js:65: config.component?.consent?.privacyPolicy ||
components/Consent.js:68: config.component?.country === false
components/Consent.js:72: config.component?.consent?.intro === false
components/Consent.js:79: const confirmOptOut = !(config.component.consent?.confirm === false); // by default we ask for confirmation
components/Consent.js:102: {!config.component?.consent?.split && (
components/Consent.js:112: {config.component?.consent?.split && (
components/Email.js:52: if (!config.component.email?.filter?.includes("country"))
components/Email.js:59: if (config.component?.email?.listUrl) {
components/Email.js:60: fetchData(config.component.email.listUrl);
components/Email.js:63: typeof config.component.email.to === "string"
components/Email.js:64: ? config.component.email.to?.split(",")
components/Email.js:74: }, [config.component, config.hook, setAllProfiles]);
components/Email.js:112: const bcc = config.component.email?.bcc;
components/Email.js:130: if (config.component.email?.cc === true) {
components/Email.js:135: config.component.email?.to &&
components/Email.js:136: typeof config.component.email.to === "string"
components/Email.js:138: to = config.component.email.to;
components/Email.js:181: {config.component.email.progress && (
components/Email.js:184: {config.component.email?.filter?.includes("country") && (
components/Email.js:185: <Country form={form} list={config.component?.twitter?.countries} />
components/Email.js:187: {config.component.email?.showTo !== false && (
components/Country.js:86: country: config.data.country || config.component.country,
components/EmailAction.js:74: onClick={config.component?.email?.split === true ? mail : null}
components/EmailAction.js:81: {config.component?.email?.split === true && (
components/Clickify.js:3: // config.component.widget?.mobileVersion;
components/campax/Initiative.js:71: config.component.initiative.prefixActionPage +
components/italy/Register.js:106: config.test ? "test" : config.component?.register?.actionType || "sign",
components/italy/Register.js:266: sitekey={config.component.register.hcaptcha}
components/italy/Register.js:295: t(config.component.register?.button || "register")}
components/italy/Consent.js:85: url: config.component.consent.privacyPolicy,
components/italy/Consent.js:86: urlRegister: config.component.consent.content,
components/eci/Details.js:13: const eci = config.component.eci;
components/eci/Support.js:110: +config.component.eci.actionpage,
components/eci/Support.js:112: { captcha: token, apiUrl: config.component.eci.apiUrl }
components/eci/Support.js:249: geocountries={config.component.eci.geocountries}
components/eci/Support.js:265: sitekey={config.component.eci.hcaptcha}
components/eci/Stepper.js:22: config.component.eci.starts === "email"
components/eci/Country.js:61: country: config.data.country || config.component.country,
components/ImplicitConsent.js:45: config.component?.consent?.privacyPolicy ||
components/ImplicitConsent.js:48: config.component?.country === false
components/Twitter.js:49: if (!config.component.twitter?.filter.includes("country"))
components/Twitter.js:56: if (config.component?.twitter?.listUrl)
components/Twitter.js:57: fetchData(config.component.twitter.listUrl);
components/Twitter.js:58: }, [config.component, config.hook, setAllProfiles]);
components/Twitter.js:107: {config.component.twitter?.filter?.includes("country") && (
components/Twitter.js:108: <Country form={form} list={config.component?.twitter?.countries} />
components/Share.js:119: {config.component.share?.top && <Actions {...props} />}
components/Share.js:130: {!config.component.share?.top && <Actions {...props} />}
components/Share.js:132: {config.component.share?.next && (
components/Share.js:173: {!!config.component?.share?.email && (
components/Share.js:182: {!!config.component?.share?.reddit && (
components/Share.js:196: if (config.component.share?.anonymous === true) return; // do not record the share if anonymous
components/donate/Sepa.js:53: config.test ? "test" : config.component?.register?.actionType || "donate",
components/donate/Sepa.js:136: {config.component?.donate?.field?.phone === true && (
components/ProgressCounter.js:76: const goal = nextStep(count, config.component.counter?.steps);
components/ProgressCounter.js:77: const separator = config.component.counter?.separator;
components/Mep.js:46: if (config.component?.twitter?.listUrl)
components/Mep.js:47: fetchData(config.component.twitter.listUrl);
components/Mep.js:48: }, [config.component, config.hook, setAllProfiles]);
hooks/usePaypal.js:102: if (!config.component.donation?.paypal?.clientId) return;
hooks/usePaypal.js:105: (config.test ? "sb" : config.component.donation.paypal.clientId || "sb");
hooks/useCount.js:38: const apiUrl = config.component?.useCount?.apiUrl || null;
components/donate/Amount.js:122: const average = config.component.donation?.amount?.oneoff?.average;
components/donate/Amount.js:128: : config.component.donation?.subTitle;
components/donate/Amount.js:129: const image = config.component.donation?.image;
components/donate/Amount.js:144: if (config.component.donation.external?.url) {
components/donate/Amount.js:163: config.component.donation.external.url + amount + params,
components/donate/Amount.js:213: {config.component.donation?.monthly !== false && (
components/donate/Amount.js:245: {!config.component.donation.external && (

```

```
