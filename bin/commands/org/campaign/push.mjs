import { getCampaignList } from "proca/src/commands/campaign/list.mjs";
import Command from "../../../builderCommand.mjs";
import { pushCampaign } from "../../../campaign.js";

export default class OrgCampaignPush extends Command {
  static description = "push all the campaigns of an organisation";

  static examples = ["$ proca-cli org campaign push -o climate-action"];

  static args = this.multiid();

  static flags = {
    ...this.flagify({ multiid: false, name: "organisation", char: "o" }),
  };

  push = async props => {
    const campaigns = await getCampaignList(props.name);
    const result = [];
    for (const campaign of campaigns) {
      // only the campaigns led by this organisation
      if (campaign.org?.name !== props.name) continue;
      // do not process all campaigns in parallel but in sequence
      result.push(await pushCampaign(campaign.name));
    }
    return result;
  };

  async run() {
    const { flags } = await this.parse();
    return this.output(await this.push(flags));
  }
}
