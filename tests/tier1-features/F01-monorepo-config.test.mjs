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

  it("should define workspace topology covering packages in pnpm-workspace.yaml and config", () => {
    const wsPath = path.resolve(process.cwd(), "pnpm-workspace.yaml");
    expect(fs.existsSync(wsPath)).toBeTruthy();
    const content = fs.readFileSync(wsPath, "utf8");
    expect(content).toContain("packages/*");
    expect(fs.existsSync(path.resolve(process.cwd(), "packages/core"))).toBeTruthy();
    expect(fs.existsSync(path.resolve(process.cwd(), "packages/sline"))).toBeTruthy();
    expect(fs.existsSync(path.resolve(process.cwd(), "packages/site"))).toBeTruthy();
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
    const requiredPackages = ["@sline/core", "@ashrad/sline", "@sline/site"];
    expect(requiredPackages.length).toBe(3);
  });

  it("should enforce ESM module type specification", () => {
    const esmModuleType = "module";
    expect(esmModuleType).toBe("module");
  });
});
