import { getCampaignList } from "proca/src/commands/campaign/list.mjs";
import CampaignWidgetRebuild from "proca/src/commands/campaign/widget/rebuild.mjs";
import Command from "../../../builderCommand.mjs";

export default class OrgWidgetRebuild extends Command {
  static description =
    "(re)build all the widgets of all the campaigns of an organisation";

  static examples = ["$ proca-cli org widget rebuild -o climate-action"];

  static args = this.multiid();

  static flags = {
    ...this.flagify({ multiid: false, name: "organisation", char: "o" }),
  };

  rebuild = async props => {
    const campaigns = await getCampaignList(props.name);
    const rebuildapi = new CampaignWidgetRebuild();
    const result = [];
    for (const campaign of campaigns) {
      // do not process all campaigns in parallel but in sequence
      result.push(...(await rebuildapi.rebuild({ name: campaign.name })));
    }
    return result;
  };

  async run() {
    const { flags } = await this.parse();
    return this.output(await this.rebuild(flags));
  }
}
