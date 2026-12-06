// @cadence-os/mcp-exporters — .xlsx generator tests
import { describe, it, expect } from "vitest";
import { exportXlsx } from "../src/xlsx";
import { Workbook } from "exceljs";

function bytesStartsWithPk(bytes: Uint8Array): boolean {
  return bytes[0] === 0x50 && bytes[1] === 0x4b;
}

describe("exportXlsx (.xlsx)", () => {
  it("produces a valid .xlsx ZIP with workbook.xml and a live SUM formula", async () => {
    const result = await exportXlsx({
      format: "xlsx",
      fileName: "ratecard.xlsx",
      workspaceId: "00000000-0000-0000-0000-000000000001",
      content: {
        title: "Rate Card — Q3 Delivery",
        sheets: [
          {
            name: "Rate Card",
            rows: [
              ["Role", "Rate", "Monthly Cost"],
              ["Developer", 150, "=B2*160"],
              ["Designer", 120, "=B3*160"],
              ["Total", "", "=SUM(C2:C3)"],
            ],
          },
        ],
      },
    });

    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
    const bytes = result.data!.bytes;
    // ZIP local file header signature
    expect(bytesStartsWithPk(bytes)).toBe(true);
    expect(bytes.length).toBeGreaterThan(1000);

    // Load the workbook back to validate structure, sheet name, values & formula
    const workbook = new Workbook();
    await workbook.xlsx.load(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    );
    expect(workbook.worksheets.length).toBeGreaterThan(0);
    const sheet = workbook.getWorksheet("Rate Card");
    expect(sheet).toBeDefined();
    expect(sheet!.getCell("A1").value).toBe("Role");
    expect(sheet!.getCell("B2").value).toBe(150);
    expect(sheet!.getCell("C2").value).toBe("=B2*160");
    expect(sheet!.getCell("C4").value).toBe("=SUM(C2:C3)");
  });

  it("returns ok:false on invalid content", async () => {
    const result = await exportXlsx({
      format: "xlsx",
      fileName: "bad.xlsx",
      workspaceId: "00000000-0000-0000-0000-000000000001",
      content: { title: 123 as unknown as string },
    });

    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("xlsx-error");
  });
});
