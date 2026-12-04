// Technical measurement only; never infer functional acceptance from deployment.
export function measureAcceptance(inventory, expectedCount) {
  const unknown = { completed: null, remaining: null };
  if (!Number.isSafeInteger(expectedCount) || expectedCount <= 0 ||
      !Array.isArray(inventory) || inventory.length !== expectedCount) return unknown;
  const ids = new Set();
  let accepted = 0;
  for (const row of inventory) {
    if (!row || typeof row.id !== 'string' || !row.id.trim() ||
        ids.has(row.id.trim()) || typeof row.source !== 'string' || !row.source.trim() ||
        !['pending', 'accepted'].includes(row.status)) return unknown;
    ids.add(row.id.trim());
    if (row.status === 'accepted') {
      if (!['commit', 'test', 'deployment', 'acceptance'].every(k =>
        typeof row[k] === 'string' && row[k].trim())) return unknown;
      accepted++;
    }
  }
  // Never report 100% before every requirement is accepted, or 0% after acceptance begins.
  const rounded = Math.round(accepted / expectedCount * 10000) / 100;
  const completed = accepted === 0 ? 0 : accepted === expectedCount ? 100 : Math.max(0.01, Math.min(99.99, rounded));
  return { completed, remaining: Math.round((100 - completed) * 100) / 100 };
}
