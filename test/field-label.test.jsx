import AITextField from "@components/field/AITextField";
import SnowflakeTextField from "@components/field/SnowflakeTextField";
import { init as initLayout } from "@hooks/useLayout";
import { render } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

initLayout({});
vi.mock("@hooks/useConfig", () => ({
  useCampaignConfig: () => ({
    lang: "en",
    locale: "en",
    campaign: { name: "test" },
    component: { loader: { url: false } },
  }),
}));
vi.mock("react-i18next", () => ({
  initReactI18next: { type: "3rdParty", init: () => {} },
  useTranslation: () => ({ t: (k) => k, i18n: { exists: () => true } }),
}));

// above 30 characters the label is rendered as a legend outside the field
const LONG = "Welcher Ort in deiner Stadt braucht dringend mehr kühlendes Grün?";

const renderField = (Field, label) => {
  const Harness = () => {
    const form = useForm();
    return <Field form={form} name="comment" label={label} />;
  };
  return render(<Harness />).container;
};

describe.each([
  ["AITextField", AITextField],
  ["SnowflakeTextField", SnowflakeTextField],
])("%s label", (_, Field) => {
  it("keeps the label inside the field when it is short", () => {
    const container = renderField(Field, "Comment");
    const label = container.querySelector("label");
    const input = container.querySelector("textarea");
    expect(label.textContent).toContain("Comment");
    expect(label.getAttribute("for")).toBe(input.id);
    expect(input.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("names the field from the legend when the label is long", () => {
    const container = renderField(Field, LONG);
    const legend = container.querySelector("legend");
    const input = container.querySelector("textarea");
    expect(container.querySelector("label")).toBeNull();
    expect(legend.textContent).toBe(LONG);
    expect(input.getAttribute("aria-labelledby")).toBe(legend.id);
  });
});
