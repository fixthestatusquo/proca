import Command from "../../builderCommand.mjs";
import { saveCampaign } from "../../campaign.js";
import { read } from "../../config.js";
import { setFlags, setPath } from "../../setConfig.mjs";

export default class CampaignSet extends Command {
  static description = "set a value in the config of a campaign";

  static examples = [
    "<%= config.bin %> <%= command.id %> climate-action --component=donation.external.query --value=xxxx",
    "<%= config.bin %> <%= command.id %> climate-action --key=component.donation.external.query --value=xxxx",
  ];

  static args = this.multiid();

  static flags = {
    ...this.flagify({ multiid: false, name: "campaign" }),
    ...setFlags,
  };

  set = async props => {
    const campaign = read(`campaign/${props.name}`);
    if (!campaign) this.error(`can't read campaign ${props.name}`);
    campaign.config = setPath(campaign.config, props);
    saveCampaign(campaign);
    return campaign;
  };

  async run() {
    const { flags } = await this.parse();
    if (!flags.component && !flags.key) this.error("need --component or --key");
    return this.output(await this.set(flags));
  }
}
