import type { ClientEventPayload, MetaCapiRequest, MetaEvent, MetaUserData } from '../types';
import {
  hashEmail,
  hashExternalId,
  hashPhone,
  sanitizeCurrency,
  sanitizeEventId,
  sanitizeEventName,
  sanitizePlainText,
  sanitizeUrl,
  sanitizeValue
} from './sanitize';

export async function buildMetaPayload(
  clientPayload: ClientEventPayload,
  request: Request
): Promise<MetaCapiRequest> {
  const eventId = sanitizeEventId(clientPayload.event_id);

  // Headers capturados no edge elevam o EMQ sem depender de scripts client-side.
  const userData: MetaUserData = {};
  const clientIp = request.headers.get('cf-connecting-ip');
  const userAgent = request.headers.get('user-agent');
  const fbp = sanitizePlainText(clientPayload.fbp, 256);
  const fbc = sanitizePlainText(clientPayload.fbc, 256);

  if (clientIp) userData.client_ip_address = clientIp;
  if (userAgent) userData.client_user_agent = userAgent;
  if (fbp) userData.fbp = fbp;
  if (fbc) userData.fbc = fbc;

  const [emailHash, phoneHash, externalIdHash] = await Promise.all([
    hashEmail(clientPayload.email),
    hashPhone(clientPayload.phone),
    hashExternalId(clientPayload.external_id)
  ]);

  if (emailHash) userData.em = [emailHash];
  if (phoneHash) userData.ph = [phoneHash];
  if (externalIdHash) userData.external_id = [externalIdHash];

  const value = sanitizeValue(clientPayload.value);
  const currency = sanitizeCurrency(clientPayload.currency);
  const customData: { value?: number; currency?: string } = {};

  if (value !== undefined) customData.value = value;
  if (currency) customData.currency = currency;
  const eventSourceUrl = sanitizeUrl(clientPayload.event_source_url);

  const event: MetaEvent = {
    event_name: sanitizeEventName(clientPayload.event_name),
    event_time: Math.floor(Date.now() / 1000),
    event_id: eventId,
    action_source: 'website',
    user_data: userData
  };

  if (eventSourceUrl) event.event_source_url = eventSourceUrl;
  if (Object.keys(customData).length > 0) event.custom_data = customData;

  return {
    data: [event]
  };
}
