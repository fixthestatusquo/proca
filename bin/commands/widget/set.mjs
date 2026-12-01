import Command from "../../builderCommand.mjs";
import { read, save } from "../../config.js";
import { setFlags, setPath } from "../../setConfig.mjs";

export default class WidgetSet extends Command {
  static description = "set a value in the config of a widget";

  static examples = [
    "<%= config.bin %> <%= command.id %> -i 42 --component=donation.external.query --value=xxxx",
    "<%= config.bin %> <%= command.id %> -i 42 --key=component.donation.external.query --value=xxxx",
  ];

  static args = this.multiid();

  static flags = {
    ...this.flagify({ multiid: true, name: "widget" }),
    ...setFlags,
  };

  set = async props => {
    const widget = read(props.id);
    if (!widget) this.error(`can't read widget ${props.id}`);
    const next = setPath(widget, props);
    save(next);
    return next;
  };

  async run() {
    const { flags } = await this.parse();
    if (!flags.component && !flags.key) this.error("need --component or --key");
    return this.output(await this.set(flags));
  }
}
