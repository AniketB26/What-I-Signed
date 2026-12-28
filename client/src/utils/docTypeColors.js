const cobalt = { bg: 'bg-cobalt-50', text: 'text-cobalt-700', border: 'border-cobalt-600' };
const forest = { bg: 'bg-forest-50', text: 'text-forest-700', border: 'border-forest-600' };
const ochre = { bg: 'bg-ochre-100', text: 'text-ochre-700', border: 'border-ochre-700' };
const press = { bg: 'bg-press-50', text: 'text-press-700', border: 'border-press-600' };
const ink = { bg: 'bg-paper-200', text: 'text-ink-900', border: 'border-ink-700' };

export const docTypeColors = {
  rental: { ...cobalt, label: 'Rental' },
  lease: { ...cobalt, label: 'Lease' },
  employment: { ...forest, label: 'Employment' },
  loan: { ...ochre, label: 'Loan' },
  subscription: { ...ochre, label: 'Subscription' },
  insurance: { ...forest, label: 'Insurance' },
  service: { ...cobalt, label: 'Service' },
  nda: { ...press, label: 'NDA' },
  society: { ...ink, label: 'Society' },
  other: { ...ink, label: 'Other' },
};

/**
 * Status color mappings
 */
export const statusColors = {
  queued: { ...ink, label: 'Queued' },
  uploaded: { ...cobalt, label: 'Uploaded' },
  processing: { ...ochre, label: 'Processing' },
  extracting: { ...ochre, label: 'Extracting' },
  chunking: { ...ochre, label: 'Chunking' },
  embedding: { ...cobalt, label: 'Embedding' },
  analyzing: { ...cobalt, label: 'Analyzing' },
  ready: { ...forest, label: 'Ready' },
  failed: { ...press, label: 'Failed' },
};

/**
 * Severity color mappings for alerts and red flags
 */
export const severityColors = {
  low: cobalt,
  medium: ochre,
  high: press,
  info: cobalt,
  warning: ochre,
  critical: press,
};

/**
 * Get color set for a document type
 * @param {string} docType
 * @returns {object} { bg, text, border, label }
 */
export const getDocTypeColor = (docType) => {
  return docTypeColors[docType] || docTypeColors.other;
};

/**
 * Get color set for a status
 * @param {string} status
 * @returns {object} { bg, text, border, label }
 */
export const getStatusColor = (status) => {
  return statusColors[status] || statusColors.queued;
};

/**
 * Get color set for a severity level
 * @param {string} severity
 * @returns {object} { bg, text, border }
 */
export const getSeverityColor = (severity) => {
  return severityColors[severity] || severityColors.info;
};
