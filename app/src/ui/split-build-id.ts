/** Splits the version line around the build id (the LAST occurrence: the date before it never holds it), so the id can sit in its own element. A line without the id comes back whole. */
export function splitBuildId(line: string, id: string): [string, string, string] {
  if (!id || !line.includes(id)) return [line, '', ''];
  const at = line.lastIndexOf(id);
  return [line.slice(0, at), id, line.slice(at + id.length)];
}
