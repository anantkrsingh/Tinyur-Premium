// Keep in step with destination() in Next-URL-Shortner/src/lib/campaigns.ts so both
// redirect services send campaign visitors to the same tagged URL.

export type Labels = {
  channel: string | null;
  partner: string | null;
  placement: string | null;
};

export function destination(
  raw: string,
  campaign: string,
  labels: Labels,
  token?: string,
): string {
  const url = new URL(raw);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Use an HTTP or HTTPS URL.');
  }
  const channel = labels.channel?.toLowerCase() || 'unknown';
  url.searchParams.set('utm_source', channel);
  url.searchParams.set('utm_medium', labels.placement ? 'qr' : channel);
  url.searchParams.set('utm_campaign', campaign);
  url.searchParams.delete('tinyur_id');
  if (token) url.searchParams.set('tinyur_id', token);
  return url.href;
}
