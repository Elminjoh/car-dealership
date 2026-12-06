import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/csv";

describe("csv", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(csvCell('Ford "Focus", 1.0')).toBe('"Ford ""Focus"", 1.0"');
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
  });
  it("neutralises spreadsheet formulas in text but not numbers", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvCell("+44 7700")).toBe("'+44 7700");
    expect(csvCell(-500)).toBe("-500");
  });
  it("renders empty values and booleans", () => {
    expect(toCsv(["a", "b", "c"], [[null, true, 3]])).toBe("a,b,c\r\n,Yes,3\r\n");
  });
});
