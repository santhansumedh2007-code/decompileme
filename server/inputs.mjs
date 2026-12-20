export const maxBodyBytes = 64 * 1024;
const signup = ['username', 'email', 'language', 'agree'];
const fields = {
  login: ['username', 'password'],
  register: signup,
  verify: [...signup, 'ticket', 'code', 'password'],
  requestAdminCode: ['account', 'password'],
  claimAdmin: ['account', 'ticket', 'code'],
  logout: ['account'],
  delete: ['account', 'password'],
  password: ['account', 'password', 'newPassword'],
  admin: ['account', 'operation', 'target', 'revision', 'signupOpen', 'notice', 'day', 'challenge'],
  save: ['account', 'revision', 'player']
};
const profile = ['name', 'language', 'tint', 'solved', 'saved', 'days', 'solvedIn'];
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function validEnvelope(body) {
  if (!object(body) || typeof body.action !== 'string' || !Object.hasOwn(fields, body.action)) return false;
  return Object.entries(body).every(([key, value]) => key === 'action' ||
    (fields[body.action].includes(key) && (key === 'player' || ['string', 'boolean', 'number'].includes(typeof value))));
}

export function validProgress(player, catalog) {
  if (!object(player) || !Object.keys(player).every(key => profile.includes(key))) return false;
  if (player.name !== undefined && (typeof player.name !== 'string' || player.name.length > 26)) return false;
  if (player.tint !== undefined && ![0, 1, 2, 3].includes(player.tint)) return false;
  if (player.language !== undefined && !catalog.validLanguage(player.language)) return false;
  const validId = id => typeof id === 'string' && !!catalog.variant(id);
  for (const list of [player.solved, player.saved]) {
    if (list !== undefined && (!Array.isArray(list) || list.length > catalog.challenges.length || !list.every(validId))) return false;
  }
  if (player.days !== undefined && (!Array.isArray(player.days) || player.days.length > 3663 ||
      !player.days.every(Number.isSafeInteger))) return false;
  if (player.solvedIn === undefined) return true;
  return object(player.solvedIn) && Object.entries(player.solvedIn).every(([id, marks]) =>
    validId(id) && typeof marks === 'string' && marks.length <= catalog.languages.length);
}

// Enforce the byte limit even when the server adapter supplies a stream with
// no declared length. Decode only after bounding the whole message.
export async function readAccountBody(request) {
  const declared = request.headers.get('content-length');
  if (declared !== null && (!/^[0-9]+$/.test(declared) || request.headers.has('transfer-encoding'))) {
    return { status: 400, error: 'Invalid request length.' };
  }
  const tooLarge = { status: 413, error: 'Request too large.' };
  if (Number(declared) > maxBodyBytes) return tooLarge;
  const invalid = { status: 400, error: 'Invalid account request.' };
  if (!request.body) return invalid;
  let size = 0;
  const chunks = [];
  for await (const chunk of request.body) {
    size += chunk.byteLength;
    if (size > maxBodyBytes) return tooLarge;
    chunks.push(chunk);
  }
  if (declared !== null && Number(declared) !== size) return invalid;
  try {
    const raw = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, size));
    const body = JSON.parse(raw);
    return validEnvelope(body) ? { body } : invalid;
  } catch { return invalid; }
}
