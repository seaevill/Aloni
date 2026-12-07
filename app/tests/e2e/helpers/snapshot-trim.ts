// The failure snapshot printed in the CI log is capped so the log stays readable. The cap used to be 130 lines, which hid everything below a long list inside an open dialog (the text box value, the add button, the error line).
// 300 lines fits an open sheet with its lists; when more is cut, the last line says how many, so a cut is never mistaken for the end of the page.
export const SNAPSHOT_MAX_LINES = 300;

export function trimSnapshot(text: string, maxLines: number = SNAPSHOT_MAX_LINES): string {
  const lines = text.split('\n');
  if (lines.length <= maxLines) return text;
  return [...lines.slice(0, maxLines), `... (${lines.length - maxLines} more snapshot lines cut, ${lines.length} in total)`].join('\n');
}
