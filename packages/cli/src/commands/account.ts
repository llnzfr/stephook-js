import { client, DEFAULT_ORIGIN, mask, origin, requireCredential, type Me } from '../api';
import type { Context } from '../context';

export async function logout(ctx: Context): Promise<void> {
  const removed = await ctx.credentials.delete(origin(ctx));
  ctx.out(removed ? 'Signed out: the token saved here is removed.' : 'Not signed in here.');
  if (ctx.env.STEPHOOK_TOKEN) ctx.out('STEPHOOK_TOKEN is still set in this shell.');
}

export async function whoami(ctx: Context): Promise<void> {
  const cred = await requireCredential(ctx);
  const me = await client(ctx, cred).get<Me>('/me');
  const { principal, organization } = me;
  ctx.out(`Organization  ${organization.name} (${organization.plan} plan)`);
  if (principal.credential === 'site_token') {
    ctx.out(`Credential    site token, scope ${principal.scope}, for one site`);
  } else {
    ctx.out(`Credential    user token, role ${principal.role}`);
  }
  ctx.out(
    `Token         ${mask(cred.token)} from ${cred.from === 'env' ? 'STEPHOOK_TOKEN' : 'stephook login'}`,
  );
  if (origin(ctx) !== DEFAULT_ORIGIN) ctx.out(`StepHook      ${origin(ctx)}`);
}
