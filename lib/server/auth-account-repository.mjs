export const roles = Object.freeze(['empresa', 'caminhoneiro', 'motorista', 'ajudante']);

export function createAccountRepository(client) {
  if (typeof client?.query !== 'function') throw new TypeError('Invalid SQL client');
  return {
    async findByLogin(login) {
      const { rows } = await client.query(
        'SELECT id, password_hash FROM auth_accounts WHERE login = $1', [login]);
      if (rows.length !== 1) return null;
      return { id: rows[0].id, passwordHash: rows[0].password_hash };
    },
    async listRoles(accountId) {
      const { rows } = await client.query(
        'SELECT role FROM auth_account_roles WHERE account_id = $1 ORDER BY role', [accountId]);
      const result = rows.map(row => row.role);
      if (result.some(role => !roles.includes(role))) throw new Error('Invalid stored role');
      return result;
    }
  };
}
