import 'server-only';
import { supabaseAdmin } from './supabase-admin';

const MAX_FAILS = 5;
const LOCK_MIN = 15;

/** 원장님(관리자) 계정과, 등록된 Authenticator 앱(검증 완료)이 있는지 */
export async function findAdmin() {
  const db = supabaseAdmin();
  const { data: p } = await db.from('profiles').select('id').eq('role', 'admin').order('created_at').limit(1).maybeSingle();
  if (!p) return null;
  const { data } = await db.auth.admin.getUserById(p.id);
  const user = data.user;
  if (!user?.email) return null;
  const factor = user.factors?.find((f) => f.factor_type === 'totp' && f.status === 'verified');
  return { db, user, factorId: factor?.id ?? null };
}

type Meta = { login_fail?: number; locked_until?: string };

/** 잠겨 있으면 남은 분, 아니면 0 */
export function lockedMinutes(meta: Meta) {
  const until = meta.locked_until ? new Date(meta.locked_until).getTime() : 0;
  return until > Date.now() ? Math.ceil((until - Date.now()) / 60000) : 0;
}

export async function recordResult(admin: NonNullable<Awaited<ReturnType<typeof findAdmin>>>, ok: boolean) {
  const meta = (admin.user.app_metadata ?? {}) as Meta;
  const fails = ok ? 0 : (meta.login_fail ?? 0) + 1;
  const locked_until = !ok && fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MIN * 60000).toISOString() : null;
  await admin.db.auth.admin.updateUserById(admin.user.id, {
    app_metadata: { ...meta, login_fail: locked_until ? 0 : fails, locked_until },
  });
  return { locked: !!locked_until, left: MAX_FAILS - fails };
}
