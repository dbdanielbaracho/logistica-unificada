// Technical measurement only; never infer acceptance from inventory size.
export function acceptanceMetrics(rows, expectedIds) {
  if (!Array.isArray(rows) || !Array.isArray(expectedIds) || !expectedIds.length) return null;
  const validId = id => typeof id === 'string' && id.trim() === id && id.length > 0;
  const ids = new Set(expectedIds);
  if (ids.size !== expectedIds.length || !Array.from(expectedIds).every(validId) || rows.length !== ids.size) return null;
  const seen = new Set();
  let accepted = 0;
  for (const row of rows) {
    if (!row || !ids.has(row.id) || seen.has(row.id)) return null;
    seen.add(row.id);
    if (!['pending','blocked','accepted'].includes(row.status)) return null;
    if (row.status === 'accepted') {
      if (!['requirement','commit','testRun','deployment'].every(k => validId(row[k]))) return null;
      accepted++;
    }
  }
  const completed = Math.round(accepted * 10000 / ids.size) / 100;
  return { total: ids.size, accepted, completed, remaining: Math.round((100-completed)*100)/100 };
}
