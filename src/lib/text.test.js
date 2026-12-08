import { describe, expect, it } from "vitest";
import { hasEmoji } from "./text.js";

describe("hasEmoji", () => {
  it("passes plain text, digits and punctuation", () => {
    const plain = ["42", "8", "#", "*", "a line\nand an other", "", undefined];
    for (const value of plain) expect(hasEmoji(value)).toBe(false);
  });

  it("blocks emojis", () => {
    const emojis = ["💧", "⚡", "❤️", "🇩🇪", "👍🏽"];
    for (const value of emojis) expect(hasEmoji(value)).toBe(true);
  });
});
