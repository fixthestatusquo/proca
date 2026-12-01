import { getCampaignList } from "proca/src/commands/campaign/list.mjs";
import { Flags } from "proca/src/index.mjs";
import Command from "proca/src/procaCommand.mjs";
import CampaignWidgetPull from "./pull.mjs";

export default class CampaignWidgetFetch extends Command {
  static description =
    "fetch all the widgets of all the campaigns of an organisation";

  static examples = ["$ proca-cli campaign widget fetch -o climate-action"];

  static flags = {
    ...this.flagify(),
    org: Flags.string({
      char: "o",
      description: "name of the organisation",
      helpValue: "<organisation name>",
      required: true,
    }),
  };

  fetch = async props => {
    const campaigns = await getCampaignList(props.org);
    const pullapi = new CampaignWidgetPull();
    const result = [];
    for (const campaign of campaigns) {
      // do not process all campaigns in parallel but in sequence
      result.push(...(await pullapi.pull({ name: campaign.name })));
    }
    return result;
  };

  async run() {
    const { flags } = await this.parse();
    const r = await this.fetch(flags);
    return this.output(r);
  }
}
