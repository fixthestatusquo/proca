import PreviousStepConfirm from "@components/layout/PreviousStepConfirm";
import ProcaStyle from "@components/ProcaStyle";
import { init as initLayout } from "@hooks/useLayout";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

initLayout({});
vi.mock("@hooks/useData", () => ({
  default: () => [{ privacy: "opt-in" }],
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: key => key,
    i18n: { exists: () => false },
  }),
}));

describe("PreviousStepConfirm", () => {
  it.each(["confirmOptIn", "confirmAction"])(
    "shows %s outside the host page's stacking context",
    setting => {
      const { container, unmount } = render(
        <ProcaStyle>
          <PreviousStepConfirm email={{ [setting]: true }} />
        </ProcaStyle>
      );
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent(`consent.${setting}`);
      expect(container).not.toContainElement(alert);

      unmount();
      expect(alert).not.toBeInTheDocument();
    }
  );
});
