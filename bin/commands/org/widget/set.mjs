import WidgetList from "proca/src/commands/widget/list.mjs";
import Command from "../../../builderCommand.mjs";
import { read, save } from "../../../config.js";
import { setFlags, setPath } from "../../../setConfig.mjs";

export default class OrgWidgetSet extends Command {
  static description =
    "set a value in the config of all the widgets of an organisation";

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
    const wapi = new WidgetList([]);
    wapi.flags.config = true; //we need to fetch each widget config
    const widgets = await wapi.fetchOrg(props.name); //list all widgets
    const result = [];
    for (const widget of widgets) {
      // do not process all widgets in parallel but in sequence
      const local = read(widget.id);
      if (!local) {
        this.warn(`not pulled, skipping ${widget.id}`);
        continue;
      }
      const next = setPath(local, props);
      save(next);
      result.push(next);
    }
    return result;
  };

  async run() {
    const { flags } = await this.parse();
    if (!flags.component && !flags.key) this.error("need --component or --key");
    return this.output(await this.set(flags));
  }
}
