import { merge } from "es-toolkit/compat";
import { Flags } from "proca/src/index.mjs";

export const setFlags = {
  component: Flags.string({
    description:
      "path in the config of the component (prefixed with component.)",
    helpValue: "<component.path>",
    exclusive: ["key"],
  }),
  key: Flags.string({
    description: "path in the config",
    helpValue: "<config.path>",
    exclusive: ["component"],
  }),
  value: Flags.string({
    description: "value to set",
    required: true,
  }),
};

const parseValue = value => {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

// --component=a.b is the same as --key=component.a.b
export const setPath = (target, { component, key, value }) => {
  const path = component ? `component.${component}` : key;
  if (!path) throw new Error("need --component or --key");
  const change = path
    .split(".")
    .reduceRight((acc, part) => ({ [part]: acc }), parseValue(value));
  return merge(target, change);
};
