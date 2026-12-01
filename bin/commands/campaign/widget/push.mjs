import { getCampaignList } from "proca/src/commands/campaign/list.mjs";
import WidgetList from "proca/src/commands/widget/list.mjs";
import { Flags } from "proca/src/index.mjs";
import Command from "proca/src/procaCommand.mjs";
import WidgetPush from "../../widget/push.mjs";

export default class CampaignWidgetPush extends Command {
  static description =
    "push all the widgets of all the campaigns of an organisation";

  static examples = ["$ proca-cli campaign widget push -o climate-action"];

  static flags = {
    ...this.flagify(),
    org: Flags.string({
      char: "o",
      description: "name of the organisation",
      helpValue: "<organisation name>",
      required: true,
    }),
  };

  push = async props => {
    const campaigns = await getCampaignList(props.org);
    const wapi = new WidgetList();
    const pushapi = new WidgetPush();
    const result = [];
    for (const campaign of campaigns) {
      const widgets = await wapi.fetchCampaign(campaign.name); //list all widgets
      for (const widget of widgets) {
        // do not process all widgets in parallel but in sequence
        result.push(await pushapi.push(widget.id));
      }
    }
    return result;
  };

  async run() {
    const { flags } = await this.parse();
    const r = await this.push(flags);
    return this.output(r);
  }
}
