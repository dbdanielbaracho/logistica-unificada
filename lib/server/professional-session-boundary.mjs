import { readSessionCookie } from './session-cookie-boundary.mjs';
import { createProfessionalSimulation } from '../professional-simulation.mjs';

// Internal fixture adapter only. No public route or real contract is enabled.
const roles = {company:'empresa',driver:'motorista',helper:'ajudante'};
export function createProfessionalSessionBoundary(sessions, accounts, service=createProfessionalSimulation()) {
  return async function execute(cookie, input) {
    const session = await sessions.resolve(readSessionCookie(cookie));
    if (!session || typeof session.userId !== 'string' || !/^fixture-[a-z0-9-]+$/.test(session.userId)) throw new Error('forbidden');
    if (!input || !['publish','apply','select'].includes(input.action) || !['driver','helper'].includes(input.type)) throw new Error('invalid-action');
    const role = input.action === 'apply' ? input.type : 'company';
    if (!(await accounts.listRoles(session.userId)).includes(roles[role])) throw new Error('forbidden');
    const actor = {id:session.userId,role};
    return service[input.action](actor,input.type,input.id,input.professional);
  };
}
