// ANSI & Visual Width assertion utilities

export function stripAnsi(str) {
  if (typeof str !== "string") return "";
  // Regular expression for matching ANSI escape codes
   
  return str.replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, "");
}

export function getCjkWidth(str) {
  const clean = stripAnsi(str);
  let width = 0;
  for (let i = 0; i < clean.length; i++) {
    const code = clean.codePointAt(i);
    // Handle surrogate pairs by advancing index if code > 0xFFFF
    if (code > 0xFFFF) {
      i++;
    }
    // Zero-width characters & control chars
    if (code === 0 || (code >= 0x01 && code <= 0x1F) || (code >= 0x7F && code <= 0x9F) || code === 0x200B) {
      continue;
    }
    // Wide character ranges: CJK, full-width punctuation, Emojis, Symbols
    if (
      (code >= 0x1100 && code <= 0x115F) || // Hangul Jamo
      (code >= 0x2300 && code <= 0x23FF) || // Misc Technical (⏳, ⌛, etc.)
      (code >= 0x2600 && code <= 0x27BF) || // Misc Symbols & Dingbats (⚡, ⚙, ✉, etc.)
      (code >= 0x2B50 && code <= 0x2B55) || // Stars (⭐)
      (code >= 0x2E80 && code <= 0xA4CF && code !== 0x303F) || // CJK Radicals, Symbols, Han
      (code >= 0xAC00 && code <= 0xD7A3) || // Hangul Syllables
      (code >= 0xF900 && code <= 0xFAFF) || // CJK Compatibility Ideographs
      (code >= 0xFE10 && code <= 0xFE19) || // Vertical forms
      (code >= 0xFE30 && code <= 0xFE6F) || // CJK Compatibility Forms
      (code >= 0xFF00 && code <= 0xFF60) || // Fullwidth Forms
      (code >= 0xFFE0 && code <= 0xFFE6) || // Fullwidth Symbols
      (code >= 0x1F000 && code <= 0x1FAFF) || // Emojis & Pictographs (🤖, 🌿, 🧠, etc.)
      (code >= 0x20000 && code <= 0x2FFFD) || // CJK Extension B
      (code >= 0x30000 && code <= 0x3FFFD)    // CJK Extension C
    ) {
      width += 2;
    } else {
      width += 1;
    }
  }
  return width;
}

export function hasTrueColor(str) {
   
  return /\x1b\[38;2;\d+;\d+;\d+m|\x1b\[48;2;\d+;\d+;\d+m/.test(str);
}

export function extractTrueColors(str) {
   
  const regex = /\x1b\[(?:38|48);2;(\d+);(\d+);(\d+)m/g;
  const colors = [];
  let match;
  while ((match = regex.exec(str)) !== null) {
    colors.push({
      r: parseInt(match[1], 10),
      g: parseInt(match[2], 10),
      b: parseInt(match[3], 10)
    });
  }
  return colors;
}

export function hexToRgb(hex) {
  const cleanHex = hex.replace(/^#/, "");
  const num = parseInt(cleanHex, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

export function validateConfigSchema(config) {
  if (!config || typeof config !== "object") return false;
  if (config.version !== 1) return false;
  if (typeof config.activePreset !== "string") return false;
  if (!["en", "zh-tw", "ja", "tl", "es"].includes(config.language)) return false;
  if (typeof config.theme !== "string") return false;
  if (!["slant", "round", "bullet", "pipe", "arrow", "ascii"].includes(config.separator)) return false;
  if (!config.wrapping || typeof config.wrapping !== "object") return false;
  if (!["smart-wrap", "truncate", "none"].includes(config.wrapping.mode)) return false;
  if (!Array.isArray(config.widgets)) return false;
  if (!config.presets || typeof config.presets !== "object") return false;
  return true;
}
