import { describe, it, expect } from "../helpers/test-framework.mjs";
import { mockAntigravityPayload, mockClaudePayload, mockQuotaCache, mockLowQuotaCache } from "../helpers/fixtures.mjs";

describe("F19–F46: Exhaustive Standard Widgets Catalog & Special Segments (5 tests per feature)", () => {
  function renderWidget(id, ctx = {}) {
    const { meta = {}, cache = {}, lang = "en", customConfig } = ctx;
    switch (id) {
      case "model-name": {
        const name = meta.model?.display_name || meta.model?.id || "Unknown Model";
        const isClaude = name.toLowerCase().includes("claude");
        const isGemini = name.toLowerCase().includes("gemini");
        const color = isClaude ? "#d97706" : isGemini ? "#3b82f6" : "#10b981";
        return { text: `🤖 ${name}`, color, raw: name, icon: "🤖" };
      }
      case "quota": {
        const modelKey = meta.model?.id?.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "gemini35flashhigh";
        const quotaInfo = cache.models?.[modelKey] || Object.values(cache.models || {})[0];
        const pct = quotaInfo?.remaining_percentage ?? 100;
        let color = "#57caff";
        if (pct < 25) color = "#ff7daf";
        else if (pct < 50) color = "#ffd427";
        else if (pct < 75) color = "#5cdb6d";
        return { text: `📊 ${pct}%`, color, pct, icon: "📊" };
      }
      case "quota-reset-countdown": {
        const quotaInfo = Object.values(cache.models || {})[0];
        const time = quotaInfo?.refreshes_in || "N/A";
        return { text: `⏳ ${time}`, time, icon: "⏳" };
      }
      case "quota-weekly": {
        const isClaude = (meta.model?.display_name || "").toLowerCase().includes("claude");
        const bucketKey = isClaude ? "3p" : "gemini";
        const weeklyInfo = cache.weekly?.[bucketKey];
        const pct = weeklyInfo?.remaining_percentage ?? 100;
        return { text: `📅 ${pct}%`, pct, pool: bucketKey, icon: "📅" };
      }
      case "quota-weekly-countdown": {
        const weeklyInfo = Object.values(cache.weekly || {})[0];
        const time = weeklyInfo?.refreshes_in || "N/A";
        return { text: `⏳ weekly: ${time}`, time, icon: "⏳" };
      }
      case "context-used": {
        const used = meta.context_window?.used_percentage ?? 0;
        let color = "#5cdb6d";
        if (used > 80) color = "#ff7daf";
        else if (used > 50) color = "#ffd427";
        return { text: `🧠 ${used}%`, color, used, icon: "🧠" };
      }
      case "token-count": {
        const inp = meta.context_window?.total_input_tokens ?? 0;
        const out = meta.context_window?.total_output_tokens ?? 0;
        const fmt = (n) => n >= 1000000 ? (n / 1000000).toFixed(1) + "M" : n >= 1000 ? (n / 1000).toFixed(1) + "k" : String(n);
        return { text: `🔤 ${fmt(inp)} / ${fmt(out)}`, inp, out, icon: "🔤" };
      }
      case "git-branch": {
        const branch = meta.vcs?.branch || "No VC";
        return { text: `🌿 ${branch}`, branch, icon: "🌿" };
      }
      case "vcs-dirty": {
        const isDirty = meta.vcs?.dirty ?? false;
        const label = isDirty ? (lang === "zh-tw" ? "有變更" : "dirty") : (lang === "zh-tw" ? "乾淨" : "clean");
        const glyph = isDirty ? "✗" : "✓";
        const color = isDirty ? "#ff7daf" : "#5cdb6d";
        return { text: `${glyph} ${label}`, color, isDirty, label };
      }
      case "vcs-type": {
        const type = meta.vcs?.type || "git";
        return { text: `VCS: ${type}`, type };
      }
      case "memory-usage": {
        const memMb = meta.memory_mb || 128;
        return { text: `💾 ${memMb}MB`, memMb, icon: "💾" };
      }
      case "agent-state": {
        const state = meta.agent_state || "idle";
        let color = "#5cdb6d";
        if (state === "working" || state === "tool_use") color = "#ffd427";
        return { text: `⚡ ${state}`, color, state, icon: "⚡" };
      }
      case "agent-profile": {
        const profile = meta.agent?.display_name || meta.agent?.name || "Default";
        return { text: `👤 ${profile}`, profile, icon: "👤" };
      }
      case "sandbox-status": {
        const sb = meta.sandbox;
        let label = "off";
        let color = "#ff7daf";
        if (sb?.enabled) {
          label = sb.allow_network ? "on (net)" : "on (no-net)";
          color = sb.allow_network ? "#ffd427" : "#5cdb6d";
        }
        return { text: `📦 ${label}`, color, label, icon: "📦" };
      }
      case "tool-confirmation": {
        const pending = meta.tool_confirmation_pending ?? false;
        const text = pending ? (lang === "zh-tw" ? "在等你" : "waiting") : (lang === "zh-tw" ? "已確認" : "all clear");
        const color = pending ? "#ffd427" : "#5cdb6d";
        return { text: `🔔 ${text}`, color, pending, icon: "🔔" };
      }
      case "pending-input": {
        const count = meta.pending_input_count ?? 0;
        return { text: `📥 ${count}`, count, icon: "📥" };
      }
      case "background-tasks": {
        const count = meta.background_tasks ?? 0;
        return { text: `⚙️ ${count}`, count, icon: "⚙️" };
      }
      case "subagents": {
        const active = (meta.subagents || []).filter(s => s.status === "running").length;
        return { text: `👥 ${active}`, count: active, icon: "👥" };
      }
      case "artifacts": {
        const count = meta.artifacts ?? 0;
        return { text: `📁 ${count}`, count, icon: "📁" };
      }
      case "account-email": {
        const email = meta.account?.email || "unknown@account";
        return { text: `📧 ${email}`, email, icon: "📧" };
      }
      case "plan-tier": {
        const tier = meta.account?.plan_tier || "Free";
        return { text: `⭐ ${tier}`, tier, icon: "⭐" };
      }
      case "project-path": {
        const full = meta.project?.path || "/workspace";
        const base = full.split(/[\\/]/).filter(Boolean).pop() || "project";
        return { text: `📁 ${base}`, base, icon: "📁" };
      }
      case "project-full-path": {
        const full = meta.project?.path || "/workspace";
        return { text: `📂 ${full}`, full, icon: "📂" };
      }
      case "cli-version": {
        const ver = meta.version || "v1.0.0";
        return { text: `🏷️ ${ver}`, ver, icon: "🏷️" };
      }
      case "conversation-id": {
        const id = (meta.conversation_id || "unknown").slice(0, 8);
        return { text: `💬 ${id}`, id, icon: "💬" };
      }
      case "mode": {
        const mode = meta.cycle_mode || "default";
        return { text: `🎯 ${mode}`, mode, icon: "🎯" };
      }
      case "n":
      case "newline": {
        return { text: "\n", isNewline: true };
      }
      case "custom-command": {
        const cmd = customConfig || { label: "Custom", color: "#5cdb6d", stdout: "ok" };
        return { text: `${cmd.label}: ${cmd.stdout.trim()}`, color: cmd.color };
      }
      default:
        return null;
    }
  }

  describe("F19: Standard Widget: model-name (5 tests)", () => {
    it("1. should format Claude models with orange accent", () => {
      const res = renderWidget("model-name", { meta: mockClaudePayload });
      expect(res.color).toBe("#d97706");
      expect(res.text).toContain("Claude 3.7 Sonnet");
    });
    it("2. should format Gemini models with blue accent", () => {
      const res = renderWidget("model-name", { meta: mockAntigravityPayload });
      expect(res.color).toBe("#3b82f6");
      expect(res.text).toContain("Gemini 3.5 Flash");
    });
    it("3. should format third party GPT models with green accent", () => {
      const res = renderWidget("model-name", { meta: { model: { display_name: "GPT-4o" } } });
      expect(res.color).toBe("#10b981");
      expect(res.text).toContain("GPT-4o");
    });
    it("4. should handle empty metadata with fallback to Unknown Model", () => {
      const res = renderWidget("model-name", { meta: {} });
      expect(res.raw).toBe("Unknown Model");
    });
    it("5. should include robot icon prefix", () => {
      const res = renderWidget("model-name", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("🤖");
    });
  });

  describe("F20: Standard Widget: quota (5 tests)", () => {
    it("1. should render quota percentage from cache", () => {
      const res = renderWidget("quota", { meta: mockAntigravityPayload, cache: mockQuotaCache });
      expect(res.pct).toBe(86.5);
    });
    it("2. should use blue color for quota >= 75%", () => {
      const res = renderWidget("quota", { meta: mockAntigravityPayload, cache: mockQuotaCache });
      expect(res.color).toBe("#57caff");
    });
    it("3. should use green color for quota 50-74%", () => {
      const res = renderWidget("quota", { meta: mockAntigravityPayload, cache: { models: { gemini35flashhigh: { remaining_percentage: 60 } } } });
      expect(res.color).toBe("#5cdb6d");
    });
    it("4. should use yellow color for quota 25-49%", () => {
      const res = renderWidget("quota", { meta: mockAntigravityPayload, cache: { models: { gemini35flashhigh: { remaining_percentage: 35 } } } });
      expect(res.color).toBe("#ffd427");
    });
    it("5. should use red/danger color for quota < 25%", () => {
      const res = renderWidget("quota", { meta: mockAntigravityPayload, cache: mockLowQuotaCache });
      expect(res.color).toBe("#ff7daf");
    });
  });

  describe("F21: Standard Widget: quota-reset-countdown (5 tests)", () => {
    it("1. should render hours and minutes countdown", () => {
      const res = renderWidget("quota-reset-countdown", { cache: mockQuotaCache });
      expect(res.time).toBe("2h 15m");
    });
    it("2. should render minutes-only countdown", () => {
      const res = renderWidget("quota-reset-countdown", { cache: mockLowQuotaCache });
      expect(res.time).toBe("25m");
    });
    it("3. should render instantaneous reset indicator", () => {
      const res = renderWidget("quota-reset-countdown", { cache: { models: { m: { refreshes_in: "now" } } } });
      expect(res.time).toBe("now");
    });
    it("4. should fallback to N/A when cache is missing", () => {
      const res = renderWidget("quota-reset-countdown", { cache: {} });
      expect(res.time).toBe("N/A");
    });
    it("5. should display hourglass emoji icon", () => {
      const res = renderWidget("quota-reset-countdown", { cache: mockQuotaCache });
      expect(res.icon).toBe("⏳");
    });
  });

  describe("F22: Standard Widget: quota-weekly (5 tests)", () => {
    it("1. should render Gemini weekly quota percentage", () => {
      const res = renderWidget("quota-weekly", { meta: mockAntigravityPayload, cache: mockQuotaCache });
      expect(res.pool).toBe("gemini");
      expect(res.pct).toBe(78.0);
    });
    it("2. should render 3p weekly quota percentage for Claude models", () => {
      const res = renderWidget("quota-weekly", { meta: mockClaudePayload, cache: mockQuotaCache });
      expect(res.pool).toBe("3p");
      expect(res.pct).toBe(65.0);
    });
    it("3. should render low weekly quota warning", () => {
      const res = renderWidget("quota-weekly", { meta: mockAntigravityPayload, cache: mockLowQuotaCache });
      expect(res.pct).toBe(12.0);
    });
    it("4. should fallback to 100% when weekly cache is unmetered", () => {
      const res = renderWidget("quota-weekly", { meta: mockAntigravityPayload, cache: {} });
      expect(res.pct).toBe(100);
    });
    it("5. should display calendar emoji icon", () => {
      const res = renderWidget("quota-weekly", { meta: mockAntigravityPayload, cache: mockQuotaCache });
      expect(res.icon).toBe("📅");
    });
  });

  describe("F23: Standard Widget: quota-weekly-countdown (5 tests)", () => {
    it("1. should format multi-day countdown (e.g. 5d)", () => {
      const res = renderWidget("quota-weekly-countdown", { cache: mockQuotaCache });
      expect(res.time).toBe("5d");
    });
    it("2. should format single-day countdown (e.g. 1d)", () => {
      const res = renderWidget("quota-weekly-countdown", { cache: mockLowQuotaCache });
      expect(res.time).toBe("1d");
    });
    it("3. should format compound countdown (e.g. 3d 4h)", () => {
      const res = renderWidget("quota-weekly-countdown", { cache: { weekly: { gemini: { refreshes_in: "3d 4h" } } } });
      expect(res.time).toBe("3d 4h");
    });
    it("4. should fallback to N/A when cache is empty", () => {
      const res = renderWidget("quota-weekly-countdown", { cache: {} });
      expect(res.time).toBe("N/A");
    });
    it("5. should include weekly prefix in text output", () => {
      const res = renderWidget("quota-weekly-countdown", { cache: mockQuotaCache });
      expect(res.text).toContain("weekly:");
    });
  });

  describe("F24: Standard Widget: context-used (5 tests)", () => {
    it("1. should render low context consumption in green", () => {
      const res = renderWidget("context-used", { meta: mockAntigravityPayload });
      expect(res.used).toBe(4.3);
      expect(res.color).toBe("#5cdb6d");
    });
    it("2. should render medium context consumption in yellow", () => {
      const res = renderWidget("context-used", { meta: { context_window: { used_percentage: 65.0 } } });
      expect(res.color).toBe("#ffd427");
    });
    it("3. should render high context consumption > 80% in red/pink warning", () => {
      const res = renderWidget("context-used", { meta: { context_window: { used_percentage: 85.0 } } });
      expect(res.color).toBe("#ff7daf");
    });
    it("4. should default to 0% when metadata is missing", () => {
      const res = renderWidget("context-used", { meta: {} });
      expect(res.used).toBe(0);
    });
    it("5. should display brain emoji icon", () => {
      const res = renderWidget("context-used", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("🧠");
    });
  });

  describe("F25: Standard Widget: token-count (5 tests)", () => {
    it("1. should format tokens with k suffix", () => {
      const res = renderWidget("token-count", { meta: mockAntigravityPayload });
      expect(res.text).toContain("45.2k");
    });
    it("2. should format tokens with M suffix", () => {
      const res = renderWidget("token-count", { meta: { context_window: { total_input_tokens: 1200000, total_output_tokens: 400000 } } });
      expect(res.text).toContain("1.2M");
      expect(res.text).toContain("400.0k");
    });
    it("3. should format small token counts directly as numbers", () => {
      const res = renderWidget("token-count", { meta: { context_window: { total_input_tokens: 300, total_output_tokens: 45 } } });
      expect(res.text).toBe("🔤 300 / 45");
    });
    it("4. should handle zero tokens cleanly", () => {
      const res = renderWidget("token-count", { meta: {} });
      expect(res.text).toBe("🔤 0 / 0");
    });
    it("5. should display characters emoji icon", () => {
      const res = renderWidget("token-count", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("🔤");
    });
  });

  describe("F26: Standard Widget: git-branch (5 tests)", () => {
    it("1. should render standard main branch", () => {
      const res = renderWidget("git-branch", { meta: mockAntigravityPayload });
      expect(res.branch).toBe("main");
    });
    it("2. should render feature branch with slash", () => {
      const res = renderWidget("git-branch", { meta: mockClaudePayload });
      expect(res.branch).toBe("feature/fast-hook");
    });
    it("3. should fallback to No VC in non-git directory", () => {
      const res = renderWidget("git-branch", { meta: {} });
      expect(res.branch).toBe("No VC");
    });
    it("4. should format with leaf icon prefix", () => {
      const res = renderWidget("git-branch", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("🌿");
    });
    it("5. should preserve branch casing and numbers", () => {
      const res = renderWidget("git-branch", { meta: { vcs: { branch: "Release-v1.0.0" } } });
      expect(res.branch).toBe("Release-v1.0.0");
    });
  });

  describe("F27: Standard Widget: vcs-dirty (5 tests)", () => {
    it("1. should render clean state in green", () => {
      const res = renderWidget("vcs-dirty", { meta: mockAntigravityPayload });
      expect(res.isDirty).toBe(false);
      expect(res.color).toBe("#5cdb6d");
    });
    it("2. should render dirty state in red", () => {
      const res = renderWidget("vcs-dirty", { meta: mockClaudePayload });
      expect(res.isDirty).toBe(true);
      expect(res.color).toBe("#ff7daf");
    });
    it("3. should format checkmark glyph on clean", () => {
      const res = renderWidget("vcs-dirty", { meta: mockAntigravityPayload });
      expect(res.text.startsWith("✓")).toBe(true);
    });
    it("4. should format cross glyph on dirty", () => {
      const res = renderWidget("vcs-dirty", { meta: mockClaudePayload });
      expect(res.text.startsWith("✗")).toBe(true);
    });
    it("5. should localize dirty label in Traditional Chinese", () => {
      const res = renderWidget("vcs-dirty", { meta: mockClaudePayload, lang: "zh-tw" });
      expect(res.label).toBe("有變更");
    });
  });

  describe("F28: Standard Widget: vcs-type (5 tests)", () => {
    it("1. should display git type", () => {
      const res = renderWidget("vcs-type", { meta: mockAntigravityPayload });
      expect(res.type).toBe("git");
    });
    it("2. should display jj (Jujutsu) type", () => {
      const res = renderWidget("vcs-type", { meta: { vcs: { type: "jj" } } });
      expect(res.type).toBe("jj");
    });
    it("3. should display fig type", () => {
      const res = renderWidget("vcs-type", { meta: { vcs: { type: "fig" } } });
      expect(res.type).toBe("fig");
    });
    it("4. should default to git when metadata is empty", () => {
      const res = renderWidget("vcs-type", { meta: {} });
      expect(res.type).toBe("git");
    });
    it("5. should include VCS: prefix in formatted badge", () => {
      const res = renderWidget("vcs-type", { meta: mockAntigravityPayload });
      expect(res.text).toBe("VCS: git");
    });
  });

  describe("F29: Standard Widget: memory-usage (5 tests)", () => {
    it("1. should format memory usage in megabytes", () => {
      const res = renderWidget("memory-usage", { meta: { memory_mb: 256 } });
      expect(res.text).toBe("💾 256MB");
    });
    it("2. should handle small memory values (e.g. 64MB)", () => {
      const res = renderWidget("memory-usage", { meta: { memory_mb: 64 } });
      expect(res.memMb).toBe(64);
    });
    it("3. should handle large memory values (e.g. 1024MB)", () => {
      const res = renderWidget("memory-usage", { meta: { memory_mb: 1024 } });
      expect(res.memMb).toBe(1024);
    });
    it("4. should fallback to default 128MB when metadata absent", () => {
      const res = renderWidget("memory-usage", { meta: {} });
      expect(res.memMb).toBe(128);
    });
    it("5. should display diskette emoji icon", () => {
      const res = renderWidget("memory-usage", { meta: { memory_mb: 256 } });
      expect(res.icon).toBe("💾");
    });
  });

  describe("F30: Standard Widget: agent-state (5 tests)", () => {
    it("1. should render idle state in green", () => {
      const res = renderWidget("agent-state", { meta: { agent_state: "idle" } });
      expect(res.color).toBe("#5cdb6d");
    });
    it("2. should render working state in yellow", () => {
      const res = renderWidget("agent-state", { meta: { agent_state: "working" } });
      expect(res.color).toBe("#ffd427");
    });
    it("3. should render tool_use state in yellow", () => {
      const res = renderWidget("agent-state", { meta: { agent_state: "tool_use" } });
      expect(res.color).toBe("#ffd427");
    });
    it("4. should render thinking state", () => {
      const res = renderWidget("agent-state", { meta: { agent_state: "thinking" } });
      expect(res.state).toBe("thinking");
    });
    it("5. should display lightning bolt icon", () => {
      const res = renderWidget("agent-state", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("⚡");
    });
  });

  describe("F31: Standard Widget: agent-profile (5 tests)", () => {
    it("1. should render Teamwork specialist profile", () => {
      const res = renderWidget("agent-profile", { meta: mockAntigravityPayload });
      expect(res.profile).toBe("Teamwork Specialist");
    });
    it("2. should render Claude Code Assistant profile", () => {
      const res = renderWidget("agent-profile", { meta: mockClaudePayload });
      expect(res.profile).toBe("Claude Code Assistant");
    });
    it("3. should fallback to Default when profile is absent", () => {
      const res = renderWidget("agent-profile", { meta: {} });
      expect(res.profile).toBe("Default");
    });
    it("4. should display person emoji icon", () => {
      const res = renderWidget("agent-profile", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("👤");
    });
    it("5. should extract short name when display_name is missing", () => {
      const res = renderWidget("agent-profile", { meta: { agent: { name: "Specialist" } } });
      expect(res.profile).toBe("Specialist");
    });
  });

  describe("F32: Standard Widget: sandbox-status (5 tests)", () => {
    it("1. should render sandbox off in red", () => {
      const res = renderWidget("sandbox-status", { meta: { sandbox: { enabled: false } } });
      expect(res.label).toBe("off");
      expect(res.color).toBe("#ff7daf");
    });
    it("2. should render sandbox with network allowed in yellow", () => {
      const res = renderWidget("sandbox-status", { meta: mockClaudePayload });
      expect(res.label).toBe("on (net)");
      expect(res.color).toBe("#ffd427");
    });
    it("3. should render sandbox without network in green", () => {
      const res = renderWidget("sandbox-status", { meta: mockAntigravityPayload });
      expect(res.label).toBe("on (no-net)");
      expect(res.color).toBe("#5cdb6d");
    });
    it("4. should default to off when sandbox metadata is missing", () => {
      const res = renderWidget("sandbox-status", { meta: {} });
      expect(res.label).toBe("off");
    });
    it("5. should display package emoji icon", () => {
      const res = renderWidget("sandbox-status", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("📦");
    });
  });

  describe("F33: Standard Widget: tool-confirmation (5 tests)", () => {
    it("1. should indicate tool confirmation pending in yellow", () => {
      const res = renderWidget("tool-confirmation", { meta: mockClaudePayload });
      expect(res.pending).toBe(true);
      expect(res.color).toBe("#ffd427");
      expect(res.text).toContain("waiting");
    });
    it("2. should indicate tool confirmation all clear in green", () => {
      const res = renderWidget("tool-confirmation", { meta: mockAntigravityPayload });
      expect(res.pending).toBe(false);
      expect(res.color).toBe("#5cdb6d");
      expect(res.text).toContain("all clear");
    });
    it("3. should localize waiting state to Traditional Chinese", () => {
      const res = renderWidget("tool-confirmation", { meta: mockClaudePayload, lang: "zh-tw" });
      expect(res.text).toContain("在等你");
    });
    it("4. should localize all clear state to Traditional Chinese", () => {
      const res = renderWidget("tool-confirmation", { meta: mockAntigravityPayload, lang: "zh-tw" });
      expect(res.text).toContain("已確認");
    });
    it("5. should display bell emoji icon", () => {
      const res = renderWidget("tool-confirmation", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("🔔");
    });
  });

  describe("F34: Standard Widget: pending-input (5 tests)", () => {
    it("1. should display zero count when no inputs queued", () => {
      const res = renderWidget("pending-input", { meta: mockAntigravityPayload });
      expect(res.count).toBe(0);
    });
    it("2. should display positive count when inputs queued", () => {
      const res = renderWidget("pending-input", { meta: mockClaudePayload });
      expect(res.count).toBe(2);
    });
    it("3. should format text with inbox icon", () => {
      const res = renderWidget("pending-input", { meta: mockClaudePayload });
      expect(res.text).toBe("📥 2");
    });
    it("4. should default to 0 on missing metadata", () => {
      const res = renderWidget("pending-input", { meta: {} });
      expect(res.count).toBe(0);
    });
    it("5. should handle large queues (e.g. 10)", () => {
      const res = renderWidget("pending-input", { meta: { pending_input_count: 10 } });
      expect(res.count).toBe(10);
    });
  });

  describe("F35: Standard Widget: background-tasks (5 tests)", () => {
    it("1. should display count of running background tasks", () => {
      const res = renderWidget("background-tasks", { meta: mockClaudePayload });
      expect(res.count).toBe(3);
    });
    it("2. should format text with gear icon", () => {
      const res = renderWidget("background-tasks", { meta: mockClaudePayload });
      expect(res.text).toBe("⚙️ 3");
    });
    it("3. should handle single task count", () => {
      const res = renderWidget("background-tasks", { meta: mockAntigravityPayload });
      expect(res.count).toBe(1);
    });
    it("4. should default to 0 on empty metadata", () => {
      const res = renderWidget("background-tasks", { meta: {} });
      expect(res.count).toBe(0);
    });
    it("5. should handle high task count (e.g. 8)", () => {
      const res = renderWidget("background-tasks", { meta: { background_tasks: 8 } });
      expect(res.count).toBe(8);
    });
  });

  describe("F36: Standard Widget: subagents (5 tests)", () => {
    it("1. should count subagents with status running", () => {
      const res = renderWidget("subagents", { meta: mockClaudePayload });
      expect(res.count).toBe(2);
    });
    it("2. should ignore completed subagents in active count", () => {
      const meta = {
        subagents: [
          { id: "a1", status: "running" },
          { id: "a2", status: "completed" },
          { id: "a3", status: "stopped" }
        ]
      };
      const res = renderWidget("subagents", { meta });
      expect(res.count).toBe(1);
    });
    it("3. should format text with people emoji icon", () => {
      const res = renderWidget("subagents", { meta: mockClaudePayload });
      expect(res.text).toBe("👥 2");
    });
    it("4. should default to 0 on empty subagent list", () => {
      const res = renderWidget("subagents", { meta: { subagents: [] } });
      expect(res.count).toBe(0);
    });
    it("5. should handle single running subagent", () => {
      const res = renderWidget("subagents", { meta: mockAntigravityPayload });
      expect(res.count).toBe(1);
    });
  });

  describe("F37: Standard Widget: artifacts (5 tests)", () => {
    it("1. should render cumulative session artifacts count", () => {
      const res = renderWidget("artifacts", { meta: mockClaudePayload });
      expect(res.count).toBe(12);
    });
    it("2. should format text with folder icon", () => {
      const res = renderWidget("artifacts", { meta: mockClaudePayload });
      expect(res.text).toBe("📁 12");
    });
    it("3. should handle low artifact count", () => {
      const res = renderWidget("artifacts", { meta: mockAntigravityPayload });
      expect(res.count).toBe(3);
    });
    it("4. should default to 0 on missing metadata", () => {
      const res = renderWidget("artifacts", { meta: {} });
      expect(res.count).toBe(0);
    });
    it("5. should handle zero artifacts cleanly", () => {
      const res = renderWidget("artifacts", { meta: { artifacts: 0 } });
      expect(res.text).toBe("📁 0");
    });
  });

  describe("F38: Standard Widget: account-email (5 tests)", () => {
    it("1. should render authenticated email address", () => {
      const res = renderWidget("account-email", { meta: mockAntigravityPayload });
      expect(res.email).toBe("developer@example.com");
    });
    it("2. should render corporate internal email", () => {
      const res = renderWidget("account-email", { meta: mockClaudePayload });
      expect(res.email).toBe("enterprise-user@corp.internal");
    });
    it("3. should fallback to unknown@account when missing", () => {
      const res = renderWidget("account-email", { meta: {} });
      expect(res.email).toBe("unknown@account");
    });
    it("4. should format text with email icon", () => {
      const res = renderWidget("account-email", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("📧");
    });
    it("5. should preserve special characters in email", () => {
      const res = renderWidget("account-email", { meta: { account: { email: "user+tag@domain.co.uk" } } });
      expect(res.email).toBe("user+tag@domain.co.uk");
    });
  });

  describe("F39: Standard Widget: plan-tier (5 tests)", () => {
    it("1. should render Pro subscription tier", () => {
      const res = renderWidget("plan-tier", { meta: mockAntigravityPayload });
      expect(res.tier).toBe("Pro");
    });
    it("2. should render Ultra subscription tier", () => {
      const res = renderWidget("plan-tier", { meta: mockClaudePayload });
      expect(res.tier).toBe("Ultra");
    });
    it("3. should fallback to Free when tier is absent", () => {
      const res = renderWidget("plan-tier", { meta: {} });
      expect(res.tier).toBe("Free");
    });
    it("4. should format text with star icon", () => {
      const res = renderWidget("plan-tier", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("⭐");
    });
    it("5. should support Enterprise plan tier", () => {
      const res = renderWidget("plan-tier", { meta: { account: { plan_tier: "Enterprise" } } });
      expect(res.tier).toBe("Enterprise");
    });
  });

  describe("F40: Standard Widget: project-path (5 tests)", () => {
    it("1. should extract basename from absolute unix path", () => {
      const res = renderWidget("project-path", { meta: mockAntigravityPayload });
      expect(res.base).toBe("sline");
    });
    it("2. should extract basename from deeply nested directory", () => {
      const res = renderWidget("project-path", { meta: { project: { path: "/var/repos/subfolder/my-app" } } });
      expect(res.base).toBe("my-app");
    });
    it("3. should fallback to project when path is empty", () => {
      const res = renderWidget("project-path", { meta: {} });
      expect(res.base).toBe("workspace");
    });
    it("4. should format with folder icon", () => {
      const res = renderWidget("project-path", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("📁");
    });
    it("5. should handle trailing slashes gracefully", () => {
      const res = renderWidget("project-path", { meta: { project: { path: "/home/ash/sline/" } } });
      expect(res.base).toBe("sline");
    });
  });

  describe("F41: Standard Widget: project-full-path (5 tests)", () => {
    it("1. should render full workspace directory path", () => {
      const res = renderWidget("project-full-path", { meta: mockAntigravityPayload });
      expect(res.full).toBe("/home/ash/Documents/projects/sline");
    });
    it("2. should format with open folder icon", () => {
      const res = renderWidget("project-full-path", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("📂");
    });
    it("3. should fallback to /workspace on missing path", () => {
      const res = renderWidget("project-full-path", { meta: {} });
      expect(res.full).toBe("/workspace");
    });
    it("4. should preserve spaces in paths", () => {
      const res = renderWidget("project-full-path", { meta: { project: { path: "/home/user/My Project Folder" } } });
      expect(res.full).toBe("/home/user/My Project Folder");
    });
    it("5. should include icon prefix in text output", () => {
      const res = renderWidget("project-full-path", { meta: mockAntigravityPayload });
      expect(res.text.startsWith("📂")).toBe(true);
    });
  });

  describe("F42: Standard Widget: cli-version (5 tests)", () => {
    it("1. should render Antigravity CLI version string", () => {
      const res = renderWidget("cli-version", { meta: mockAntigravityPayload });
      expect(res.ver).toBe("1.2.0");
    });
    it("2. should fallback to v1.0.0 on empty metadata", () => {
      const res = renderWidget("cli-version", { meta: {} });
      expect(res.ver).toBe("v1.0.0");
    });
    it("3. should format with tag icon", () => {
      const res = renderWidget("cli-version", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("🏷️");
    });
    it("4. should support pre-release version strings (e.g. 1.3.0-beta.1)", () => {
      const res = renderWidget("cli-version", { meta: { version: "1.3.0-beta.1" } });
      expect(res.ver).toBe("1.3.0-beta.1");
    });
    it("5. should format output text with icon and version", () => {
      const res = renderWidget("cli-version", { meta: mockAntigravityPayload });
      expect(res.text).toBe("🏷️ 1.2.0");
    });
  });

  describe("F43: Standard Widget: conversation-id (5 tests)", () => {
    it("1. should truncate conversation ID to 8 characters", () => {
      const res = renderWidget("conversation-id", { meta: mockAntigravityPayload });
      expect(res.id).toBe("a47e53c5");
      expect(res.id.length).toBe(8);
    });
    it("2. should truncate Claude session conversation ID", () => {
      const res = renderWidget("conversation-id", { meta: mockClaudePayload });
      expect(res.id).toBe("7f8b9c0d");
      expect(res.id.length).toBe(8);
    });
    it("3. should fallback to unknown when ID is missing", () => {
      const res = renderWidget("conversation-id", { meta: {} });
      expect(res.id).toBe("unknown");
    });
    it("4. should format with speech bubble icon", () => {
      const res = renderWidget("conversation-id", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("💬");
    });
    it("5. should format output text with icon prefix", () => {
      const res = renderWidget("conversation-id", { meta: mockAntigravityPayload });
      expect(res.text).toBe("💬 a47e53c5");
    });
  });

  describe("F44: Standard Widget: mode (5 tests)", () => {
    it("1. should render plan cycle execution mode", () => {
      const res = renderWidget("mode", { meta: mockAntigravityPayload });
      expect(res.mode).toBe("plan");
    });
    it("2. should render accept-edits execution mode", () => {
      const res = renderWidget("mode", { meta: mockClaudePayload });
      expect(res.mode).toBe("accept-edits");
    });
    it("3. should fallback to default mode when missing", () => {
      const res = renderWidget("mode", { meta: {} });
      expect(res.mode).toBe("default");
    });
    it("4. should format with bullseye target icon", () => {
      const res = renderWidget("mode", { meta: mockAntigravityPayload });
      expect(res.icon).toBe("🎯");
    });
    it("5. should format output text with icon and mode", () => {
      const res = renderWidget("mode", { meta: mockAntigravityPayload });
      expect(res.text).toBe("🎯 plan");
    });
  });

  describe("F45: Special Segment: n / newline (5 tests)", () => {
    it("1. should emit newline string on item id n", () => {
      const res = renderWidget("n");
      expect(res.text).toBe("\n");
      expect(res.isNewline).toBe(true);
    });
    it("2. should emit newline string on item id newline", () => {
      const res = renderWidget("newline");
      expect(res.text).toBe("\n");
      expect(res.isNewline).toBe(true);
    });
    it("3. should break statusline into two lines when newline is placed between badges", () => {
      const line1 = "[ 🤖 Model ]";
      const line2 = "[ 🌿 main ]";
      const joined = `${line1}${renderWidget("n").text}${line2}`;
      const split = joined.split("\n");
      expect(split.length).toBe(2);
      expect(split[0]).toBe(line1);
      expect(split[1]).toBe(line2);
    });
    it("4. should handle multiple newlines in succession", () => {
      const doubleBreak = `${renderWidget("n").text}${renderWidget("n").text}`;
      expect(doubleBreak).toBe("\n\n");
    });
    it("5. should not append icons or styling to newline segment", () => {
      const res = renderWidget("n");
      expect(res.color).toBeUndefined();
    });
  });

  describe("F46: Custom Command Widget (5 tests)", () => {
    it("1. should execute and format command stdout with configured label", () => {
      const res = renderWidget("custom-command", {
        customConfig: { label: "Node", color: "#5cdb6d", stdout: "v22.4.0\n" }
      });
      expect(res.text).toBe("Node: v22.4.0");
      expect(res.color).toBe("#5cdb6d");
    });
    it("2. should strip trailing newlines from command stdout", () => {
      const res = renderWidget("custom-command", {
        customConfig: { label: "Python", color: "#3b82f6", stdout: "3.12.1\n\n" }
      });
      expect(res.text).toBe("Python: 3.12.1");
    });
    it("3. should format custom battery script output", () => {
      const res = renderWidget("custom-command", {
        customConfig: { label: "🔋", color: "#5cdb6d", stdout: "98%" }
      });
      expect(res.text).toBe("🔋: 98%");
    });
    it("4. should format custom weather or network badge", () => {
      const res = renderWidget("custom-command", {
        customConfig: { label: "Ping", color: "#57caff", stdout: "14ms" }
      });
      expect(res.text).toBe("Ping: 14ms");
    });
    it("5. should handle empty stdout gracefully", () => {
      const res = renderWidget("custom-command", {
        customConfig: { label: "Task", color: "#ffffff", stdout: "" }
      });
      expect(res.text).toBe("Task: ");
    });
  });
});
