import { getCampaignList } from "proca/src/commands/campaign/list.mjs";
import Command from "../../../builderCommand.mjs";
import { saveCampaign } from "../../../campaign.js";
import { read } from "../../../config.js";
import { setFlags, setPath } from "../../../setConfig.mjs";

export default class OrgCampaignSet extends Command {
  static description =
    "set a value in the config of all the campaigns of an organisation";

  static examples = [
    "<%= config.bin %> <%= command.id %> -o climate-action --component=donation.external.query --value=xxxx",
    "<%= config.bin %> <%= command.id %> -o climate-action --key=component.donation.external.query --value=xxxx",
  ];

  static args = this.multiid();

  static flags = {
    ...this.flagify({ multiid: false, name: "organisation", char: "o" }),
    ...setFlags,
  };

  set = async props => {
    const campaigns = await getCampaignList(props.name);
    const result = [];
    for (const campaign of campaigns) {
      // only the campaigns led by this organisation
      if (campaign.org?.name !== props.name) continue;
      // do not process all campaigns in parallel but in sequence
      const local = read(`campaign/${campaign.name}`);
      if (!local) {
        this.warn(`not pulled, skipping ${campaign.name}`);
        continue;
      }
      local.config = setPath(local.config, props);
      saveCampaign(local);
      result.push(local);
    }
    return result;
  };

  async run() {
    const { flags } = await this.parse();
    if (!flags.component && !flags.key) this.error("need --component or --key");
    return this.output(await this.set(flags));
  }
}
