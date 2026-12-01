import WidgetList from "proca/src/commands/widget/list.mjs";
import Command from "../../../builderCommand.mjs";
import WidgetPull from "../../widget/pull.mjs";

export default class OrgWidgetPull extends Command {
  static description = "pull all the widgets of an organisation";

  static examples = ["$ proca-cli org widget pull -o climate-action"];

  static args = this.multiid();

  static flags = {
    ...this.flagify({ multiid: false, name: "organisation", char: "o" }),
  };

  pull = async props => {
    const wapi = new WidgetList();
    const pullapi = new WidgetPull();
    wapi.flags.config = true; //we need to fetch each widget config
    const widgets = await wapi.fetchOrg(props.name); //list all widgets
    const result = [];
    for (const widget of widgets) {
      // do not process all widgets in parallel but in sequence
      const r = await pullapi.pull(widget.id, { campaign: false });
      result.push(r[0]);
    }
    return result;
  };

  async run() {
    const { flags } = await this.parse();
    return this.output(await this.pull(flags));
  }
}
