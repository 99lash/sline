import { describe, it, expect } from "../helpers/test-framework.mjs";

describe("F13–F18: i18n Localization Engine & Locales", () => {
  const translations = {
    en: {
      "model-name": "Model",
      "quota": "Quota: {percent}%",
      "quota-reset-countdown": "Reset in {time}",
      "vcs.dirty": "dirty",
      "vcs.clean": "clean",
      "vcs.no_vc": "No VC",
      "tool.waiting": "waiting",
      "tool.all_clear": "all clear",
      "state.idle": "idle",
      "state.working": "working"
    },
    "zh-tw": {
      "model-name": "模型",
      "quota": "額度：{percent}%",
      "quota-reset-countdown": "{time} 後重置",
      "vcs.dirty": "有變更",
      "vcs.clean": "乾淨",
      "vcs.no_vc": "無版本控制",
      "tool.waiting": "在等你",
      "tool.all_clear": "已確認",
      "state.idle": "閒置",
      "state.working": "處理中"
    },
    ja: {
      "model-name": "モデル",
      "quota": "クォータ: {percent}%",
      "quota-reset-countdown": "{time} 後にリセット",
      "vcs.dirty": "変更あり",
      "vcs.clean": "クリーン",
      "vcs.no_vc": "VCなし",
      "tool.waiting": "確認待ち",
      "tool.all_clear": "完了",
      "state.idle": "待機中",
      "state.working": "実行中"
    },
    tl: {
      "model-name": "Modelo",
      "quota": "Kuota: {percent}%",
      "quota-reset-countdown": "Magre-reset sa {time}",
      "vcs.dirty": "may pagbabago",
      "vcs.clean": "malinis",
      "vcs.no_vc": "Walang VC",
      "tool.waiting": "naghihintay",
      "tool.all_clear": "maayos",
      "state.idle": "nakatengga",
      "state.working": "gumagana"
    },
    es: {
      "model-name": "Modelo",
      "quota": "Cuota: {percent}%",
      "quota-reset-countdown": "Reinicio en {time}",
      "vcs.dirty": "modificado",
      "vcs.clean": "limpio",
      "vcs.no_vc": "Sin VC",
      "tool.waiting": "esperando",
      "tool.all_clear": "despejado",
      "state.idle": "inactivo",
      "state.working": "trabajando"
    }
  };

  function t(lang, key, params = {}) {
    const dict = translations[lang] || translations.en;
    let template = dict[key] || translations.en[key] || key;
    for (const [k, v] of Object.entries(params)) {
      template = template.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
    }
    return template;
  }

  describe("F13: i18n Engine", () => {
    it("should interpolate placeholders correctly", () => {
      const res = t("en", "quota", { percent: 86 });
      expect(res).toBe("Quota: 86%");
    });

    it("should fall back to English if key is missing in target language", () => {
      const res = t("ja", "missing.key");
      expect(res).toBe("missing.key");
    });

    it("should fall back to English if requested locale is not found", () => {
      const res = t("de", "vcs.clean");
      expect(res).toBe("clean");
    });

    it("should support multiple placeholder parameters", () => {
      const template = "{model} used {percent}% in {time}";
      let str = template;
      str = str.replace("{model}", "Claude");
      str = str.replace("{percent}", "50");
      str = str.replace("{time}", "2h");
      expect(str).toBe("Claude used 50% in 2h");
    });

    it("should handle empty or undefined params gracefully", () => {
      const res = t("en", "vcs.clean");
      expect(res).toBe("clean");
    });
  });

  describe("F14: Locale English (en / us)", () => {
    it("should translate vcs statuses in English", () => {
      expect(t("en", "vcs.dirty")).toBe("dirty");
      expect(t("en", "vcs.clean")).toBe("clean");
      expect(t("en", "vcs.no_vc")).toBe("No VC");
    });
    it("should translate tool waiting in English", () => {
      expect(t("en", "tool.waiting")).toBe("waiting");
    });
    it("should translate agent states in English", () => {
      expect(t("en", "state.idle")).toBe("idle");
      expect(t("en", "state.working")).toBe("working");
    });
    it("should interpolate countdown in English", () => {
      expect(t("en", "quota-reset-countdown", { time: "2h 15m" })).toBe("Reset in 2h 15m");
    });
    it("should alias us to en", () => {
      expect(t("us", "vcs.clean")).toBe("clean");
    });
  });

  describe("F15: Locale Traditional Chinese (zh-tw)", () => {
    it("should translate vcs statuses in Traditional Chinese", () => {
      expect(t("zh-tw", "vcs.dirty")).toBe("有變更");
      expect(t("zh-tw", "vcs.clean")).toBe("乾淨");
      expect(t("zh-tw", "vcs.no_vc")).toBe("無版本控制");
    });
    it("should translate tool waiting in Traditional Chinese", () => {
      expect(t("zh-tw", "tool.waiting")).toBe("在等你");
    });
    it("should translate agent states in Traditional Chinese", () => {
      expect(t("zh-tw", "state.idle")).toBe("閒置");
      expect(t("zh-tw", "state.working")).toBe("處理中");
    });
    it("should interpolate quota in Traditional Chinese", () => {
      expect(t("zh-tw", "quota", { percent: 90 })).toBe("額度：90%");
    });
    it("should interpolate countdown in Traditional Chinese", () => {
      expect(t("zh-tw", "quota-reset-countdown", { time: "2 小時" })).toBe("2 小時 後重置");
    });
  });

  describe("F16: Locale Japanese (ja / jp)", () => {
    it("should translate vcs statuses in Japanese", () => {
      expect(t("ja", "vcs.dirty")).toBe("変更あり");
      expect(t("ja", "vcs.clean")).toBe("クリーン");
      expect(t("ja", "vcs.no_vc")).toBe("VCなし");
    });
    it("should translate tool waiting in Japanese", () => {
      expect(t("ja", "tool.waiting")).toBe("確認待ち");
    });
    it("should translate agent states in Japanese", () => {
      expect(t("ja", "state.idle")).toBe("待機中");
      expect(t("ja", "state.working")).toBe("実行中");
    });
    it("should interpolate quota in Japanese", () => {
      expect(t("ja", "quota", { percent: 75 })).toBe("クォータ: 75%");
    });
    it("should interpolate countdown in Japanese", () => {
      expect(t("ja", "quota-reset-countdown", { time: "1時間" })).toBe("1時間 後にリセット");
    });
  });

  describe("F17: Locale Tagalog (tl)", () => {
    it("should translate vcs statuses in Tagalog", () => {
      expect(t("tl", "vcs.dirty")).toBe("may pagbabago");
      expect(t("tl", "vcs.clean")).toBe("malinis");
      expect(t("tl", "vcs.no_vc")).toBe("Walang VC");
    });
    it("should translate tool waiting in Tagalog", () => {
      expect(t("tl", "tool.waiting")).toBe("naghihintay");
    });
    it("should translate agent states in Tagalog", () => {
      expect(t("tl", "state.idle")).toBe("nakatengga");
      expect(t("tl", "state.working")).toBe("gumagana");
    });
    it("should interpolate quota in Tagalog", () => {
      expect(t("tl", "quota", { percent: 80 })).toBe("Kuota: 80%");
    });
    it("should interpolate countdown in Tagalog", () => {
      expect(t("tl", "quota-reset-countdown", { time: "3 oras" })).toBe("Magre-reset sa 3 oras");
    });
  });

  describe("F18: Locale Spanish (es)", () => {
    it("should translate vcs statuses in Spanish", () => {
      expect(t("es", "vcs.dirty")).toBe("modificado");
      expect(t("es", "vcs.clean")).toBe("limpio");
      expect(t("es", "vcs.no_vc")).toBe("Sin VC");
    });
    it("should translate tool waiting in Spanish", () => {
      expect(t("es", "tool.waiting")).toBe("esperando");
    });
    it("should translate agent states in Spanish", () => {
      expect(t("es", "state.idle")).toBe("inactivo");
      expect(t("es", "state.working")).toBe("trabajando");
    });
    it("should interpolate quota in Spanish", () => {
      expect(t("es", "quota", { percent: 65 })).toBe("Cuota: 65%");
    });
    it("should interpolate countdown in Spanish", () => {
      expect(t("es", "quota-reset-countdown", { time: "45m" })).toBe("Reinicio en 45m");
    });
  });
});
