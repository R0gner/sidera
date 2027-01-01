/** What the page may do. server/main.mjs sends these, and a web server that hands out the files itself needs the same ones. */
import { LOBBY } from './address.mjs';

export const HEADERS = {
  'content-security-policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    `frame-ancestors 'self' ${LOBBY}`,
  ].join('; '),
  // fullscreen and gamepad stay allowed, here and in the frame of the lobby
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
};
/** Files with a hash in their name never change, and everything else is asked for again every time */
export const cacheOf = (path) => (path.startsWith('/assets/') ? 'public, max-age=604800, immutable' : 'no-cache');
