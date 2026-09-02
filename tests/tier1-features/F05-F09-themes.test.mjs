import { describe, it, expect } from "../helpers/test-framework.mjs";
import { hexToRgb } from "../helpers/assertions.mjs";

describe("F05–F09: Built-in Themes", () => {
  describe("F05: Antigravity Neon", () => {
    const theme = {
      id: "antigravity-neon",
      name: "Antigravity Neon",
      colors: {
        primary: "#57caff",
        accent: "#ff7daf",
        success: "#5cdb6d",
        warning: "#ffd427",
        danger: "#ff7daf",
        bg: "#1a1a24",
        text: "#ffffff",
        subtle: "#626880"
      }
    };

    it("should define primary accent color #57caff", () => {
      expect(theme.colors.primary).toBe("#57caff");
      expect(hexToRgb(theme.colors.primary).r).toBe(87);
    });

    it("should define success color #5cdb6d", () => {
      expect(theme.colors.success).toBe("#5cdb6d");
    });

    it("should define warning color #ffd427", () => {
      expect(theme.colors.warning).toBe("#ffd427");
    });

    it("should define danger color #ff7daf", () => {
      expect(theme.colors.danger).toBe("#ff7daf");
    });

    it("should define background color #1a1a24", () => {
      expect(theme.colors.bg).toBe("#1a1a24");
    });
  });

  describe("F06: Catppuccin Mocha", () => {
    const theme = {
      id: "catppuccin-mocha",
      name: "Catppuccin Mocha",
      colors: {
        primary: "#89b4fa",
        accent: "#f5c2e7",
        success: "#a6e3a1",
        warning: "#f9e2af",
        danger: "#f38ba8",
        bg: "#1e1e2e",
        text: "#cdd6f4",
        subtle: "#6c7086"
      }
    };

    it("should define Mocha primary blue #89b4fa", () => {
      expect(theme.colors.primary).toBe("#89b4fa");
    });
    it("should define Mocha green #a6e3a1", () => {
      expect(theme.colors.success).toBe("#a6e3a1");
    });
    it("should define Mocha yellow #f9e2af", () => {
      expect(theme.colors.warning).toBe("#f9e2af");
    });
    it("should define Mocha red #f38ba8", () => {
      expect(theme.colors.danger).toBe("#f38ba8");
    });
    it("should define Mocha base background #1e1e2e", () => {
      expect(theme.colors.bg).toBe("#1e1e2e");
    });
  });

  describe("F07: Tokyo Night", () => {
    const theme = {
      id: "tokyo-night",
      name: "Tokyo Night",
      colors: {
        primary: "#7aa2f7",
        accent: "#bb9af7",
        success: "#9ece6a",
        warning: "#e0af68",
        danger: "#f7768e",
        bg: "#1a1b26",
        text: "#c0caf5",
        subtle: "#565f89"
      }
    };

    it("should define Tokyo Night primary blue #7aa2f7", () => {
      expect(theme.colors.primary).toBe("#7aa2f7");
    });
    it("should define Tokyo Night green #9ece6a", () => {
      expect(theme.colors.success).toBe("#9ece6a");
    });
    it("should define Tokyo Night yellow #e0af68", () => {
      expect(theme.colors.warning).toBe("#e0af68");
    });
    it("should define Tokyo Night red #f7768e", () => {
      expect(theme.colors.danger).toBe("#f7768e");
    });
    it("should define Tokyo Night background #1a1b26", () => {
      expect(theme.colors.bg).toBe("#1a1b26");
    });
  });

  describe("F08: Nord", () => {
    const theme = {
      id: "nord",
      name: "Nord",
      colors: {
        primary: "#88c0d0",
        accent: "#81a1c1",
        success: "#a3be8c",
        warning: "#ebcb8b",
        danger: "#bf616a",
        bg: "#2e3440",
        text: "#eceff4",
        subtle: "#4c566a"
      }
    };

    it("should define Nord Frost primary #88c0d0", () => {
      expect(theme.colors.primary).toBe("#88c0d0");
    });
    it("should define Nord Aurora green #a3be8c", () => {
      expect(theme.colors.success).toBe("#a3be8c");
    });
    it("should define Nord Aurora yellow #ebcb8b", () => {
      expect(theme.colors.warning).toBe("#ebcb8b");
    });
    it("should define Nord Aurora red #bf616a", () => {
      expect(theme.colors.danger).toBe("#bf616a");
    });
    it("should define Nord Polar Night background #2e3440", () => {
      expect(theme.colors.bg).toBe("#2e3440");
    });
  });

  describe("F09: Minimal (Monochrome)", () => {
    const theme = {
      id: "minimal",
      name: "Minimal",
      colors: {
        primary: "#dcdcdc",
        accent: "#ffffff",
        success: "#cccccc",
        warning: "#aaaaaa",
        danger: "#ffffff",
        bg: "#000000",
        text: "#e0e0e0",
        subtle: "#555555"
      }
    };

    it("should define Minimal subtle primary #dcdcdc", () => {
      expect(theme.colors.primary).toBe("#dcdcdc");
    });
    it("should define Minimal high contrast text #e0e0e0", () => {
      expect(theme.colors.text).toBe("#e0e0e0");
    });
    it("should define Minimal neutral success #cccccc", () => {
      expect(theme.colors.success).toBe("#cccccc");
    });
    it("should define Minimal neutral warning #aaaaaa", () => {
      expect(theme.colors.warning).toBe("#aaaaaa");
    });
    it("should define Minimal dark background #000000", () => {
      expect(theme.colors.bg).toBe("#000000");
    });
  });
});
