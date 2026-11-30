'use strict';
const axios = require('axios');
const { isAllowedUrl } = require('./leadership-parse');

const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 15000;

/** GET with host allowlist, timeout, size cap and no cross-host redirects. Returns body text/JSON. */
async function safeGet(url, hosts, opts = {}) {
  if (!isAllowedUrl(url, hosts)) throw new Error(`Blocked URL (host not allowlisted): ${url}`);
  const res = await axios.get(url, {
    timeout: TIMEOUT_MS,
    maxContentLength: MAX_BYTES,
    maxBodyLength: MAX_BYTES,
    maxRedirects: 3,
    beforeRedirect: (o) => {
      if (!isAllowedUrl(`${o.protocol}//${o.hostname}${o.path}`, hosts)) throw new Error(`Blocked redirect to ${o.hostname}`);
    },
    ...opts,
  });
  return res;
}

module.exports = { safeGet, MAX_BYTES, TIMEOUT_MS };
