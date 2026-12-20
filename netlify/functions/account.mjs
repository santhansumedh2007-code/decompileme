import { getStore } from '@netlify/blobs';
import { accountRequest } from '../../server/account.mjs';

export const config = {
  path: '/api/account',
  rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowLimit: 30, windowSize: 60 }
};

export default function account(request) {
  const name = process.env.DECOMPLIEME_ACCOUNT_STORE?.trim() || 'decomplieme-accounts';
  const store = getStore({ name, consistency: 'strong' });
  const invitation = {
    username: process.env.DECOMPLIEME_ADMIN_USERNAME,
    email: process.env.DECOMPLIEME_ADMIN_EMAIL
  };
  return accountRequest(request, store, Date.now(), undefined, invitation);
}
