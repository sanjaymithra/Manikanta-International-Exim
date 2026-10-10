import { apiRequest, ApiClientError, getApiBaseUrl } from '@/api/client';
import { site } from '@/content/site';
import { EnquiryResponseSchema, stripUnsafeMarkup, type ValidatedEnquiryPayload } from '@/schemas/enquiry';

export type EnquirySubmissionResult =
  | {
      ok: true;
      mode: 'http' | 'mock' | 'fallback';
      referenceId: string;
      message: string;
      mailtoUrl: string;
      whatsappUrl: string;
    }
  | {
      ok: false;
      code: string;
      message: string;
      retryable: boolean;
      mailtoUrl: string;
      whatsappUrl: string;
    };

export function buildEnquiryLinks(payload: ValidatedEnquiryPayload): { mailtoUrl: string; whatsappUrl: string } {
  const safeCompany = stripUnsafeMarkup(payload.company);
  const bodyLines = [
    `${site.enquiry.emailBodyLabels.company}: ${safeCompany}`,
    `${site.enquiry.emailBodyLabels.country}: ${stripUnsafeMarkup(payload.country)}`,
    payload.email ? `Reply Email: ${stripUnsafeMarkup(payload.email)}` : '',
    payload.phone ? `Phone / WhatsApp: ${stripUnsafeMarkup(payload.phone)}` : '',
    `${site.enquiry.emailBodyLabels.products}: ${payload.products.join(', ')}`,
    `${site.enquiry.emailBodyLabels.quantity}: ${stripUnsafeMarkup(payload.quantity)}`,
    payload.message ? `${site.enquiry.emailBodyLabels.message}: ${stripUnsafeMarkup(payload.message, true)}` : '',
  ].filter(Boolean);

  const body = bodyLines.join('\n');
  const subject = `${site.enquiry.emailSubjectPrefix} ${safeCompany}`.slice(0, 180);
  const mailtoUrl = `mailto:${site.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const whatsappText = `${site.enquiry.whatsappSubject}\n${body}`;
  const whatsappUrl = `${site.contact.whatsapp}?text=${encodeURIComponent(whatsappText)}`;

  return { mailtoUrl, whatsappUrl };
}

type EnquiryAdapter = {
  send(payload: ValidatedEnquiryPayload): Promise<EnquirySubmissionResult>;
};

const mockAdapter: EnquiryAdapter = {
  async send(payload) {
    await new Promise((resolve) => window.setTimeout(resolve, 180));
    const { mailtoUrl, whatsappUrl } = buildEnquiryLinks(payload);
    return {
      ok: true,
      mode: 'mock',
      referenceId: `MIE-DRAFT-${Date.now().toString(36).toUpperCase()}`,
      message: site.enquiry.success,
      mailtoUrl,
      whatsappUrl,
    };
  },
};

const httpAdapter: EnquiryAdapter = {
  async send(payload) {
    const { mailtoUrl, whatsappUrl } = buildEnquiryLinks(payload);
    try {
      const raw = await apiRequest<unknown>('/api/v1/enquiries', {
        method: 'POST',
        body: {
          company: payload.company,
          country: payload.country,
          email: payload.email || undefined,
          phone: payload.phone || undefined,
          products: payload.products,
          quantity: payload.quantity,
          message: payload.message || undefined,
          turnstileResponse: payload.turnstileResponse || undefined,
        },
      });
      const parsed = EnquiryResponseSchema.safeParse(raw);
      if (!parsed.success || !parsed.data.ok) {
        return {
          ok: false,
          code: 'HTTP_ERROR',
          message: 'We could not confirm online delivery. Use the prefilled email or WhatsApp option below.',
          retryable: true,
          mailtoUrl,
          whatsappUrl,
        };
      }
      return {
        ok: true,
        mode: 'http',
        referenceId: parsed.data.referenceId ?? 'SUBMITTED',
        message: parsed.data.message ?? site.enquiry.success,
        mailtoUrl,
        whatsappUrl,
      };
    } catch (error) {
      if (error instanceof ApiClientError && (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT')) {
        return {
          ok: true,
          mode: 'fallback',
          referenceId: 'DIRECT-MAILTO',
          message: 'Direct server unavailable — your prefilled email and WhatsApp enquiry are ready below.',
          mailtoUrl,
          whatsappUrl,
        };
      }
      const message =
        error instanceof ApiClientError
          ? error.userMessage
          : 'Unable to submit right now. You can use the prefilled email or WhatsApp links below.';
      return {
        ok: false,
        code: error instanceof ApiClientError ? error.code : 'UNKNOWN_ERROR',
        message,
        retryable: true,
        mailtoUrl,
        whatsappUrl,
      };
    }
  },
};

export async function submitEnquiry(payload: ValidatedEnquiryPayload): Promise<EnquirySubmissionResult> {
  const adapter = getApiBaseUrl() ? httpAdapter : mockAdapter;
  return adapter.send(payload);
}
