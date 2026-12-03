// Technical authorization boundary; no commercial role mapping or route activation.
// The injected permission lookup must use trusted server-side persistence.
export function createSessionAuthorization(sessions, lookupPermission) {
  if (typeof sessions?.resolve !== 'function' || typeof lookupPermission !== 'function')
    throw new TypeError('Invalid authorization dependencies');
  return async function authorize(token, permission, resourceId) {
    if (typeof permission !== 'string' || !permission.trim() ||
        typeof resourceId !== 'string' || !resourceId.trim()) return null;
    try {
      const session = await sessions.resolve(token);
      if (!session || typeof session.userId !== 'string' || !session.userId.trim()) return null;
      const allowed = await lookupPermission(session.userId, permission, resourceId);
      return allowed === true ? { userId: session.userId } : null;
    } catch {
      return null;
    }
  };
}
