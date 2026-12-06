// @cadence-os/mcp-harness — Self-correction & reflection loop
import { z } from "zod";

export const CorrectionResultSchema = z.object({
  success: z.boolean(),
  attempts: z.number().int().nonnegative(),
  corrections: z.array(z.string()),
  finalOutput: z.unknown(),
  escalated: z.boolean(),
});

export type CorrectionResult = z.infer<typeof CorrectionResultSchema>;

export class ReflectionLoop {
  private maxAttempts: number;

  constructor(maxAttempts = 3) {
    this.maxAttempts = maxAttempts;
  }

  async run<T>(
    fn: () => Promise<T>,
    validate: (output: unknown) => { ok: boolean; error?: string }
  ): Promise<CorrectionResult> {
    const corrections: string[] = [];
    let lastError: string | undefined;

    for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
      try {
        const output = await fn();
        const check = validate(output);
        if (check.ok) {
          return {
            success: true,
            attempts: attempt,
            corrections,
            finalOutput: output,
            escalated: false,
          };
        }
        lastError = check.error ?? "validation failed";
        corrections.push(`Attempt ${attempt}: ${lastError}`);
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        corrections.push(`Attempt ${attempt}: ${lastError}`);
      }
    }

    return {
      success: false,
      attempts: this.maxAttempts,
      corrections,
      finalOutput: undefined,
      escalated: true,
    };
  }
}
