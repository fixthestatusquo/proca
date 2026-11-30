import { displayUrl } from "@lib/urlparser";
import { donationUrl } from "@lib/donation";
import { useCampaignConfig } from "@components/ABTest";
//import { useCampaignConfig } from "@hooks/useConfig";

const DonateRedirect = () => {
  // const config = useCampaignConfig();
  const config = useCampaignConfig();

  const url = donationUrl(config);
  if (!config.test) {
    if (!url) return "Invalid redirect";
    window.location.assign(url);
    return "Loading...";
  }

  //<ABTest sticky />
  return (
    <>
      promocode: {config.component.sync.promoCode.default}
      <br />
      bannerId: {config.component.sync.bannerId}
      <br />
      <a href={url} target="_blank">
        {displayUrl(url)}
      </a>
    </>
  );
};
export default DonateRedirect;
