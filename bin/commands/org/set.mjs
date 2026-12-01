import fs from "node:fs";
import Command from "../../builderCommand.mjs";
import { file, read } from "../../config.js";
import { setFlags, setPath } from "../../setConfig.mjs";

export default class OrgSet extends Command {
  static description = "set a value in the config of an organisation";

  static examples = [
    "<%= config.bin %> <%= command.id %> -o climate-action --component=register --value=true",
    "<%= config.bin %> <%= command.id %> -o climate-action --key=component.register --value=true",
  ];

  static args = this.multiid();

  static flags = {
    ...this.flagify({ multiid: false, name: "organisation", char: "o" }),
    ...setFlags,
  };

  set = async props => {
    const org = read(`org/${props.name}`);
    if (!org) this.error(`can't read organisation ${props.name}`);
    org.config = setPath(org.config, props);
    fs.writeFileSync(file(`org/${props.name}`), JSON.stringify(org, null, 2));
    return org;
  };

  async run() {
    const { flags } = await this.parse();
    if (!flags.component && !flags.key) this.error("need --component or --key");
    return this.output(await this.set(flags));
  }
}
