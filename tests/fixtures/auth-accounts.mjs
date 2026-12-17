import { roles } from '../../lib/server/auth-account-repository.mjs';
import { hashPassword } from '../../lib/server/password-crypto.mjs';

export const fixtureAccounts = Object.freeze(Array.from({length: 30}, (_, index) => {
  const suffix = String(index + 1).padStart(2, '0');
  return Object.freeze({
    id: 'fixture-account-' + suffix,
    login: 'fixture-user-' + suffix + '@example.invalid',
    password: 'simulacao-ficticia-' + suffix,
    areas: Object.freeze(index === 29 ? [...roles] : [roles[index % roles.length]])
  });
}));

// Dedicated disposable schema only. Hashes have random salts; identities are deterministic.
export async function seedFixtureAccounts(client) {
  await client.query('BEGIN');
  try {
    for (const fixture of fixtureAccounts) {
      await client.query('INSERT INTO auth_accounts (id, login, password_hash) VALUES ($1,$2,$3)',
        [fixture.id, fixture.login, await hashPassword(fixture.password)]);
      for (const role of fixture.areas) {
        await client.query('INSERT INTO auth_account_roles (account_id,role) VALUES ($1,$2)', [fixture.id, role]);
      }
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}
