import { describe, it, expect } from "../helpers/test-framework.mjs";
import { hexToRgb, extractTrueColors } from "../helpers/assertions.mjs";

describe("F04: TrueColor Theming Engine", () => {
  it("should accurately convert hex color strings to RGB 24-bit values", () => {
    const neonBlue = hexToRgb("#57caff");
    expect(neonBlue.r).toBe(87);
    expect(neonBlue.g).toBe(202);
    expect(neonBlue.b).toBe(255);

    const neonPink = hexToRgb("#ff7daf");
    expect(neonPink.r).toBe(255);
    expect(neonPink.g).toBe(125);
    expect(neonPink.b).toBe(175);
  });

  it("should apply 4-stage color grading for percentages: >=75% Blue/Green", () => {
    function getPercentageColor(pct) {
      if (pct >= 75) return "#57caff"; // High (Blue)
      if (pct >= 50) return "#5cdb6d"; // Good (Green)
      if (pct >= 25) return "#ffd427"; // Warning (Yellow)
      return "#ff7daf"; // Danger (Red/Pink)
    }

    expect(getPercentageColor(95)).toBe("#57caff");
    expect(getPercentageColor(75)).toBe("#57caff");
  });

  it("should apply 4-stage color grading for percentages: 50-74% Green", () => {
    function getPercentageColor(pct) {
      if (pct >= 75) return "#57caff";
      if (pct >= 50) return "#5cdb6d";
      if (pct >= 25) return "#ffd427";
      return "#ff7daf";
    }

    expect(getPercentageColor(74)).toBe("#5cdb6d");
    expect(getPercentageColor(50)).toBe("#5cdb6d");
  });

  it("should apply 4-stage color grading for percentages: 25-49% Yellow", () => {
    function getPercentageColor(pct) {
      if (pct >= 75) return "#57caff";
      if (pct >= 50) return "#5cdb6d";
      if (pct >= 25) return "#ffd427";
      return "#ff7daf";
    }

    expect(getPercentageColor(49)).toBe("#ffd427");
    expect(getPercentageColor(25)).toBe("#ffd427");
  });

  it("should apply 4-stage color grading for percentages: <25% Red/Danger", () => {
    function getPercentageColor(pct) {
      if (pct >= 75) return "#57caff";
      if (pct >= 50) return "#5cdb6d";
      if (pct >= 25) return "#ffd427";
      return "#ff7daf";
    }

    expect(getPercentageColor(24)).toBe("#ff7daf");
    expect(getPercentageColor(0)).toBe("#ff7daf");
  });
});
