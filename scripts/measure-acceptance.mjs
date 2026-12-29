export function measure(expected, rows) {
  if (!Array.isArray(expected) || expected.length !== 107 || new Set(expected).size !== 107 ||
      Array.from(expected).some(id => typeof id !== 'string' || !id.trim() || id !== id.trim()) || !Array.isArray(rows) || rows.length !== expected.length) return null;
  const ids = new Set(expected);
  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || !ids.delete(row.id) || !['accepted','pending','blocked'].includes(row.status)) return null;
    if (row.status === 'accepted' && !['source','implementation','positiveTest','negativeTest','boundaryTest','ci','deployment','approval'].every(k => Object.hasOwn(row, k) && typeof row[k] === 'string' && row[k].trim())) return null;
  }
  if (ids.size) return null;
  const completed = 100 * rows.filter(r => r.status === 'accepted').length / expected.length;
  return { completed, remaining: 100 - completed };
}
