/** Builds CSV text; cells starting with formula characters are prefixed to block spreadsheet injection. */
export function toCsv(rows: string[][]): string {
  return rows.map((r) => r.map((c) => {
    let v = c ?? "";
    if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
    return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  }).join(",")).join("\r\n");
}
