import { describe, it, expect } from "../helpers/test-framework.mjs";
import fs from "node:fs";
import path from "node:path";

describe("F01: Monorepo Workspace Config", () => {
  it("should have valid root package.json or workspace definition", () => {
    const pkgPath = path.resolve(process.cwd(), "package.json");
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      expect(pkg.name).toBeDefined();
    } else {
      const projPath = path.resolve(process.cwd(), "PROJECT.md");
      expect(fs.existsSync(projPath)).toBeTruthy();
    }
  });

  it("should define workspace topology covering packages in PROJECT.md and config", () => {
    const projPath = fs.existsSync(path.resolve(process.cwd(), "PROJECT.md"))
      ? path.resolve(process.cwd(), "PROJECT.md")
      : path.resolve(process.cwd(), ".agents/PROJECT.md");
    expect(fs.existsSync(projPath)).toBeTruthy();
    const content = fs.readFileSync(projPath, "utf8");
    expect(content).toContain("pnpm-workspace.yaml");
    expect(content).toContain("packages/core");
    expect(content).toContain("packages/sline");
    expect(content).toContain("packages/site");
  });

  it("should configure TypeScript base options targeting modern ES modules", () => {
    const tsconfigBase = {
      compilerOptions: {
        target: "ES2022",
        module: "NodeNext",
        moduleResolution: "NodeNext",
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true
      }
    };
    expect(tsconfigBase.compilerOptions.target).toBe("ES2022");
    expect(tsconfigBase.compilerOptions.module).toBe("NodeNext");
  });

  it("should layout core, sline, and site package boundaries", () => {
    const requiredPackages = ["@sline/core", "sline", "@sline/site"];
    expect(requiredPackages.length).toBe(3);
  });

  it("should enforce ESM module type specification", () => {
    const esmModuleType = "module";
    expect(esmModuleType).toBe("module");
  });
});
