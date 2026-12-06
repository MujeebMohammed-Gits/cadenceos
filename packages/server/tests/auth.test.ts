import { describe, it, expect } from "vitest";
import { authenticate, AuthResultSchema } from "../src/auth";

describe("authenticate", () => {
  it("allows anonymous local-dev access with no credentials", () => {
    const result = authenticate({});
    const parsed = AuthResultSchema.parse(result);
    expect(parsed.authenticated).toBe(true);
    expect(parsed.reason).toBe("local-cli-anonymous");
    expect(parsed.actor?.role).toBe("owner");
  });

  it("allows anonymous local-dev access with api-key=local-dev", () => {
    const result = authenticate({ "x-api-key": "local-dev" });
    expect(result.authenticated).toBe(true);
    expect(result.reason).toBe("local-cli-anonymous");
  });

  it("accepts cadenceos_ prefixed API key in enterprise mode", () => {
    const result = authenticate({ authorization: "Bearer cadenceos_abc123" });
    expect(result.authenticated).toBe(true);
    expect(result.reason).toBe("api-key-valid");
    expect(result.actor?.role).toBe("editor");
  });

  it("rejects invalid credentials", () => {
    const result = authenticate({ authorization: "Bearer bad-key" });
    expect(result.authenticated).toBe(false);
    expect(result.reason).toBe("invalid-or-missing-credentials");
  });

  it("reads x-api-key header", () => {
    const result = authenticate({ "x-api-key": "cadenceos_enterprise" });
    expect(result.authenticated).toBe(true);
    expect(result.reason).toBe("api-key-valid");
  });
});
