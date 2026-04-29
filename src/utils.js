// src/utils.js

import { createHash } from 'crypto';

/**
 * Generates a short code from a URL.
 * Uses the first 6 chars of a base62-encoded hash.
 */
export function generateCode(url) {
  const hash = createHash('sha256').update(url + Date.now()).digest('base64url');
  return hash.slice(0, 6);
}

/**
 * Basic URL validation
 */
export function isValidUrl(string) {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Format a stats object for display
 */
export function formatStats(link) {
  const created = new Date(link.createdAt).toLocaleString();
  const last = link.lastClickAt
    ? new Date(link.lastClickAt).toLocaleString()
    : 'Never';
  return {
    code: link.code,
    url: link.url,
    clicks: link.clicks,
    createdAt: created,
    lastClickAt: last,
  };
}
