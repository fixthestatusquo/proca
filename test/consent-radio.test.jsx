import RadioConsent from "@components/consent/Radio";
import { init as initLayout } from "@hooks/useLayout";
import { fireEvent, render } from "@testing-library/react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

initLayout({});

let config = {};
vi.mock("@hooks/useConfig", () => ({
  useCampaignConfig: () => config,
}));
vi.mock("@components/consent/Processing", () => ({ default: () => null }));
vi.mock("@components/consent/ConfirmProcessing", () => ({
  default: () => null,
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (k) => (Array.isArray(k) ? k[0] : k) }),
  Trans: ({ children }) => children,
}));

const baseConfig = (consent = {}, extra = {}) => ({
  organisation: "ACME",
  lead: { name: "lead", title: "Lead" },
  org: { name: "acme" },
  campaign: { title: "campaign" },
  component: { consent },
  ...extra,
});

const Harness = ({ setError }) => {
  const form = useForm({
    defaultValues: { privacy: undefined },
  });
  useEffect(() => {
    if (setError) form.setError("privacy", { type: "manual", message: "nope" });
  }, [form, setError]);
  return <RadioConsent form={form} />;
};

const radios = () => Array.from(document.querySelectorAll("input[type=radio]"));

describe("consent radio", () => {
  it("names the radiogroup from the legend", () => {
    config = baseConfig();
    render(<Harness />);
    const group = document.querySelector('[role="radiogroup"]');
    const legend = document.querySelector("legend");
    expect(group.getAttribute("aria-labelledby")).toBe(legend.id);
    expect(legend.textContent).toContain("consent.intro");
    expect(
      legend.querySelector(".MuiFormLabel-asterisk").getAttribute("aria-hidden")
    ).toBe("true");
  });

  it("associates and announces the error", () => {
    config = baseConfig();
    render(<Harness setError />);
    const group = document.querySelector('[role="radiogroup"]');
    const error = document.getElementById("privacy-consent-error");
    expect(error.textContent).toBe("nope");
    expect(error.getAttribute("role")).toBe("alert");
    expect(group.getAttribute("aria-describedby")).toBe(error.id);
    expect(group.getAttribute("aria-invalid")).toBe("true");
  });

  it("only mounts the confirmation alert when opting out", () => {
    config = baseConfig();
    render(<Harness />);
    expect(document.querySelector(".MuiAlert-root")).toBeNull();
    fireEvent.click(radios()[radios().length - 1]); // opt-out
    expect(document.querySelector(".MuiAlert-root")).not.toBeNull();
    expect(
      document.querySelector(".MuiAlert-root").closest(".MuiCollapse-hidden")
    ).toBeNull();
  });

  it("shows one opt-in when the org coordinates the campaign", () => {
    config = baseConfig({ split: true }, { org: { name: "lead" } });
    render(<Harness />);
    expect(radios()).toHaveLength(2); // opt-in + opt-out
  });

  it("keeps a single selection when changing a split choice", () => {
    config = baseConfig({ split: true, intro: false });
    const { getByRole } = render(<Harness />);
    const group = getByRole("radiogroup", { name: "privacy consent" });
    expect(group).not.toHaveAttribute("aria-labelledby");

    const [partner, both, neither] = radios();
    fireEvent.click(both);
    expect(both).toBeChecked();
    fireEvent.click(neither);
    expect(neither).toBeChecked();
    fireEvent.click(getByRole("button"));
    expect(partner).toBeChecked();
    expect(both).not.toBeChecked();
    expect(neither).not.toBeChecked();
  });

  it("shows both opt-ins for a supporting org", () => {
    config = baseConfig({ split: true });
    render(<Harness />);
    expect(radios()).toHaveLength(3); // opt-in, opt-in-both, opt-out
  });
});
