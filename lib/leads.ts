export const LEAD_SOURCES = [
  'WEBSITE',
  'REFERRAL',
  'INBOUND',
  'OUTBOUND',
  'CAMPAIGN',
  'SOFTWARE',
  'SOCIAL_MEDIA',
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  WEBSITE: 'Website',
  REFERRAL: 'Referral',
  INBOUND: 'Inbound',
  OUTBOUND: 'Outbound',
  CAMPAIGN: 'Campaign',
  SOFTWARE: 'Software',
  SOCIAL_MEDIA: 'Social Media',
};

export const LEAD_STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED', 'CONVERTED'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export function normalizeLeadSource(source?: string | null): LeadSource {
  const normalized = (source || 'WEBSITE').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if ((LEAD_SOURCES as readonly string[]).includes(normalized)) {
    return normalized as LeadSource;
  }
  return 'WEBSITE';
}

export function normalizeLeadStatus(status?: string | null): LeadStatus {
  const upper = (status || 'NEW').trim().toUpperCase();
  if ((LEAD_STATUSES as readonly string[]).includes(upper)) {
    return upper as LeadStatus;
  }
  return 'NEW';
}
