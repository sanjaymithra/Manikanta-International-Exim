export type LegalCategory = 'registration' | 'tax_trade' | 'contact' | 'grievance';

export type LegalField = {
  id: string;
  label: string;
  value: string;
  verified: boolean;
  required: boolean;
  category: LegalCategory;
  note?: string;
};

export const LEGAL_LAST_UPDATED = '18 December 2026';

export const legalFields: LegalField[] = [
  {
    id: 'entity_name',
    label: 'Registered Legal Entity Name & Constitution',
    value: '',
    verified: false,
    required: true,
    category: 'registration',
    note: 'Confirm Proprietorship / Partnership / LLP / Pvt Ltd legal name.',
  },
  {
    id: 'registration_id',
    label: 'CIN / LLPIN / Registration Number',
    value: '',
    verified: false,
    required: true,
    category: 'registration',
    note: 'Provide statutory registration ID matching business constitution (or N/A if sole proprietorship with Udyam).',
  },
  {
    id: 'registered_address',
    label: 'Full Registered Business Address',
    value: '',
    verified: false,
    required: true,
    category: 'registration',
    note: 'Full registered street address, city, district, state, and PIN code.',
  },
  {
    id: 'iec_number',
    label: 'Importer Exporter Code (DGFT IEC)',
    value: '',
    verified: false,
    required: true,
    category: 'tax_trade',
    note: '10-character alphanumeric DGFT IEC.',
  },
  {
    id: 'gstin',
    label: 'GSTIN',
    value: '',
    verified: false,
    required: true,
    category: 'tax_trade',
    note: '15-character Goods and Services Tax Identification Number.',
  },
  {
    id: 'apeda_rcmc',
    label: 'APEDA Registration / RCMC Details & Validity',
    value: '',
    verified: false,
    required: true,
    category: 'tax_trade',
    note: 'Relevant for agricultural produce (fresh fruits, vegetables, onions, chillies) with validity period.',
  },
  {
    id: 'fssai_license',
    label: 'FSSAI Licence Number (If Applicable)',
    value: '',
    verified: false,
    required: false,
    category: 'tax_trade',
    note: '14-digit FSSAI central/export license number if applicable.',
  },
  {
    id: 'phytosanitary_note',
    label: 'Plant Quarantine / Phytosanitary Process Note (NPPO)',
    value: '',
    verified: false,
    required: false,
    category: 'tax_trade',
    note: 'Optional process note only if confirmed by the business owner.',
  },
  {
    id: 'bank_ad_pan_policy',
    label: 'Bank AD Code & PAN Disclosure',
    value: 'Bank AD code and PAN are withheld from public pages and shared only on official buyer trade documents upon request.',
    verified: true,
    required: true,
    category: 'tax_trade',
  },
  {
    id: 'business_email',
    label: 'Official Business Email',
    value: 'info@manikantainternationalexim.com',
    verified: true,
    required: true,
    category: 'contact',
  },
  {
    id: 'business_phone',
    label: 'Business Phone / WhatsApp',
    value: '+91 7382474688',
    verified: true,
    required: true,
    category: 'contact',
  },
  {
    id: 'business_hours',
    label: 'Business Hours & Timezone',
    value: '',
    verified: false,
    required: true,
    category: 'contact',
    note: 'Confirmed operating days, hours, and IST timezone.',
  },
  {
    id: 'response_promise',
    label: 'Confirmed Enquiry Response Time',
    value: '',
    verified: false,
    required: false,
    category: 'contact',
    note: 'Only populate if an explicit SLA is confirmed by the owner.',
  },
  {
    id: 'grievance_officer_name',
    label: 'Grievance / Data Protection Officer Name',
    value: '',
    verified: false,
    required: true,
    category: 'grievance',
    note: 'Required under India Digital Personal Data Protection Act, 2023.',
  },
  {
    id: 'grievance_officer_email',
    label: 'Grievance Officer Email',
    value: 'info@manikantainternationalexim.com',
    verified: true,
    required: true,
    category: 'grievance',
  },
];

export function getPublicLegalFields(): LegalField[] {
  return legalFields.filter((field) => field.verified && field.value.trim().length > 0);
}

export function getDevLegalPreviewFields(): LegalField[] {
  return legalFields;
}

export function getUnverifiedLegalFields(): LegalField[] {
  return legalFields.filter((field) => !field.verified || field.value.trim().length === 0);
}

export function getVerifiedFieldValue(id: string): string | null {
  const match = legalFields.find((field) => field.id === id);
  if (!match || !match.verified || !match.value.trim()) return null;
  return match.value.trim();
}
