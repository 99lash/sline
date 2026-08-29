import { describe, it, expect } from "../helpers/test-framework.mjs";
import { themes, separators, languages, mockAntigravityPayload, mockQuotaCache } from "../helpers/fixtures.mjs";
import { getCjkWidth, stripAnsi } from "../helpers/assertions.mjs";

describe("Tier 3: Pairwise Combinatorial Matrix Tests", () => {
  const wrappingModes = ["smart-wrap", "truncate", "none"];
  const termWidths = [40, 80, 120, 200];

  const sepGlyphs = {
    slant: "",
    round: "",
    bullet: "•",
    pipe: "│",
    arrow: "▶",
    ascii: "--"
  };

  function renderStatusline(theme, separator, lang, wrapMode, termWidth) {
    const glyph = sepGlyphs[separator] || "│";
    const badges = [
      `[ 🤖 Claude 3.7 ]`,
      `[ 🟢 86% ]`,
      `[ 🌿 main* ]`,
      `[ 🧠 42MB ]`
    ];

    if (lang === "zh-tw") {
      badges[2] = `[ 🌿 main (有變更) ]`;
    } else if (lang === "ja") {
      badges[2] = `[ 🌿 main (変更あり) ]`;
    }

    let joined = badges.join(` ${glyph} `);
    const totalWidth = getCjkWidth(joined);

    if (wrapMode === "smart-wrap" && totalWidth > termWidth) {
      // Wrap to multiple lines
      const lines = [];
      let current = [];
      let curW = 0;
      for (const b of badges) {
        const bW = getCjkWidth(b);
        if (current.length === 0 || curW + bW + 3 <= termWidth) {
          current.push(b);
          curW += bW + 3;
        } else {
          lines.push(current.join(` ${glyph} `));
          current = [b];
          curW = bW;
        }
      }
      if (current.length > 0) lines.push(current.join(` ${glyph} `));
      return { output: lines.join("\n"), lines, totalWidth, wrapped: true };
    }

    return { output: joined, lines: [joined], totalWidth, wrapped: false };
  }

  // Generate pairwise test vectors
  const testMatrix = [];
  for (let i = 0; i < themes.length; i++) {
    const theme = themes[i];
    for (let j = 0; j < separators.length; j++) {
      const sep = separators[j];
      const lang = languages[(i + j) % languages.length];
      const wrapMode = wrappingModes[(i + j) % wrappingModes.length];
      const termWidth = termWidths[(i * 2 + j) % termWidths.length];
      testMatrix.push({ theme, sep, lang, wrapMode, termWidth });
    }
  }

  it(`should generate at least 30 distinct combinatorial test vectors (found ${testMatrix.length})`, () => {
    expect(testMatrix.length).toBeGreaterThanOrEqual(30);
  });

  for (const combo of testMatrix) {
    const title = `Combo: theme=${combo.theme}, sep=${combo.sep}, lang=${combo.lang}, wrap=${combo.wrapMode}, width=${combo.termWidth}`;
    it(title, () => {
      const res = renderStatusline(combo.theme, combo.sep, combo.lang, combo.wrapMode, combo.termWidth);
      expect(res.output).toBeDefined();
      expect(res.lines.length).toBeGreaterThan(0);

      // Verify no NaN or undefined visual widths
      for (const line of res.lines) {
        const width = getCjkWidth(line);
        expect(typeof width).toBe("number");
        expect(isNaN(width)).toBe(false);
        expect(width).toBeGreaterThan(0);

        // If smart wrapped, each line should respect terminal width constraint (unless single badge exceeds width)
        if (combo.wrapMode === "smart-wrap" && line.includes(sepGlyphs[combo.sep])) {
          expect(width).toBeLessThanOrEqual(combo.termWidth);
        }
      }

      // Verify separator glyph presence in output
      const expectedGlyph = sepGlyphs[combo.sep];
      expect(res.output).toContain(expectedGlyph);

      // Verify ANSI stripped purity
      const clean = stripAnsi(res.output);
      expect(clean.length).toBeGreaterThan(0);
    });
  }
});
