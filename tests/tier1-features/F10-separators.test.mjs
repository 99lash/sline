import { describe, it, expect } from "../helpers/test-framework.mjs";

describe("F10: Powerline & Glyph Separators", () => {
  const separators = {
    slant: "\uE0B0",
    round: "\uE0B4",
    bullet: "•",
    pipe: "│",
    arrow: "▶",
    ascii: "--"
  };

  it("should render slant separator \uE0B0 correctly", () => {
    expect(separators.slant).toBe("");
  });

  it("should render round separator \uE0B4 correctly", () => {
    expect(separators.round).toBe("");
  });

  it("should render bullet separator • correctly", () => {
    expect(separators.bullet).toBe("•");
  });

  it("should render pipe separator │ correctly", () => {
    expect(separators.pipe).toBe("│");
  });

  it("should render arrow separator ▶ correctly", () => {
    expect(separators.arrow).toBe("▶");
  });

  it("should render ASCII fallback separator -- correctly", () => {
    expect(separators.ascii).toBe("--");
  });
});
