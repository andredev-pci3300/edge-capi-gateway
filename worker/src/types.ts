export type Env = {
  META_ACCESS_TOKEN: string;
  PIXEL_ID: string;
  META_API_VERSION?: string;
  ALLOWED_ORIGIN?: string;
};

export type Currency = 'BRL' | 'USD' | 'EUR' | string;

export type ClientEventPayload = {
  event_name: 'Purchase' | 'Lead' | 'CompleteRegistration' | 'InitiateCheckout' | 'AddToCart' | string;
  event_id: string;
  event_source_url?: string;
  value?: number;
  currency?: Currency;
  email?: string;
  phone?: string;
  fbp?: string;
  fbc?: string;
  external_id?: string;
};

export type MetaUserData = {
  client_ip_address?: string;
  client_user_agent?: string;
  em?: string[];
  ph?: string[];
  fbp?: string;
  fbc?: string;
  external_id?: string[];
};

export type MetaEvent = {
  event_name: string;
  event_time: number;
  event_id: string;
  action_source: 'website';
  event_source_url?: string;
  user_data: MetaUserData;
  custom_data?: {
    value?: number;
    currency?: string;
  };
};

export type MetaCapiRequest = {
  data: MetaEvent[];
};

export type TrackResponse = {
  ok: boolean;
  status: number;
  event_id?: string;
  meta?: unknown;
  error?: string;
};
