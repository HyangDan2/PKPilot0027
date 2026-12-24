export type ProviderId = 'mock' | 'openai' | 'anthropic' | 'gemini' | 'compatible';

export interface ProviderInfo {
  id: ProviderId;
  label: string;
  short: string;
  live: boolean;
  defaultModel: string;
  keyRequired: boolean;
  docsHint: string;
}

export const PROVIDERS: ProviderInfo[] = [
  {
    id: 'mock',
    label: 'Mock (개발·테스트 전용)',
    short: 'Mock',
    live: false,
    defaultModel: 'mock-layout-v1',
    keyRequired: false,
    docsHint: '네트워크 호출 없이 고정 레이아웃을 만듭니다. 실모델 성공으로 표시되지 않습니다.',
  },
  {
    id: 'openai',
    label: 'OpenAI (BYOK)',
    short: 'OpenAI',
    live: true,
    defaultModel: 'gpt-4.1-mini',
    keyRequired: true,
    docsHint: '브라우저에서 api.openai.com을 직접 호출합니다. 키는 이 브라우저 밖으로 저장되지 않습니다.',
  },
  {
    id: 'anthropic',
    label: 'Anthropic (BYOK)',
    short: 'Anthropic',
    live: true,
    defaultModel: 'claude-sonnet-4-5',
    keyRequired: true,
    docsHint: '브라우저 직접 호출(anthropic-dangerous-direct-browser-access)을 사용합니다.',
  },
  {
    id: 'gemini',
    label: 'Google Gemini (BYOK)',
    short: 'Gemini',
    live: true,
    defaultModel: 'gemini-2.5-flash',
    keyRequired: true,
    docsHint: 'generativelanguage.googleapis.com을 직접 호출합니다. 키는 x-goog-api-key 헤더로만 보냅니다.',
  },
  {
    id: 'compatible',
    label: 'OpenAI-compatible endpoint (BYOK)',
    short: 'Compatible',
    live: true,
    defaultModel: '',
    keyRequired: false,
    docsHint: 'CORS를 허용하는 /chat/completions 엔드포인트를 직접 지정합니다. 우회 프록시는 사용하지 않습니다.',
  },
];

export function providerInfo(id: ProviderId): ProviderInfo {
  return PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0];
}

export interface AiSettings {
  provider: ProviderId;
  model: string;
  baseUrl: string;
  apiKey: string;
}

export type AiErrorCode = 'config' | 'auth' | 'forbidden' | 'rate_limit' | 'network' | 'aborted' | 'http' | 'schema';

export class AiError extends Error {
  code: AiErrorCode;
  status?: number;
  constructor(code: AiErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'AiError';
    this.code = code;
    this.status = status;
  }
}

export interface ModelRequest {
  system: string;
  user: string;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

export interface EndpointParts {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

/** Remove the API key from any text before it reaches the UI, logs or exported data. */
export function redactSecret(text: string, secret: string): string {
  if (!secret) return text;
  const cleaned = text.split(secret).join('***');
  return cleaned.length > 400 ? `${cleaned.slice(0, 400)}…` : cleaned;
}

function trimSlash(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function buildOpenAiUrl(baseUrl: string): string {
  const base = trimSlash(baseUrl || 'https://api.openai.com/v1');
  if (/\/chat\/completions$/i.test(base)) return base;
  return `${base}/chat/completions`;
}

export function validateCompatibleBaseUrl(baseUrl: string): boolean {
  try {
    const url = new URL(baseUrl.trim());
    if (url.protocol === 'https:') return true;
    return url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

export function buildProviderRequest(settings: AiSettings, req: Pick<ModelRequest, 'system' | 'user'>): EndpointParts {
  const info = providerInfo(settings.provider);
  const model = settings.model.trim() || info.defaultModel;

  if (settings.provider === 'mock') {
    throw new AiError('config', 'Mock 공급자는 네트워크 요청을 보내지 않습니다.');
  }

  if (info.keyRequired && !settings.apiKey.trim()) {
    throw new AiError('config', 'API 키를 입력해 주세요. 키는 메모리 또는 이 탭의 세션에만 보관됩니다.');
  }

  if (settings.provider === 'openai') {
    return {
      url: 'https://api.openai.com/v1/chat/completions',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: {
        model,
        temperature: 0.7,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: req.system },
          { role: 'user', content: req.user },
        ],
      },
    };
  }

  if (settings.provider === 'anthropic') {
    return {
      url: 'https://api.anthropic.com/v1/messages',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': settings.apiKey.trim(),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: {
        model,
        max_tokens: 4096,
        temperature: 0.7,
        system: req.system,
        messages: [{ role: 'user', content: req.user }],
      },
    };
  }

  if (settings.provider === 'gemini') {
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': settings.apiKey.trim(),
      },
      body: {
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: 'user', parts: [{ text: req.user }] }],
        generationConfig: { temperature: 0.7, responseMimeType: 'application/json' },
      },
    };
  }

  // OpenAI-compatible endpoint
  const baseUrl = settings.baseUrl.trim();
  if (!validateCompatibleBaseUrl(baseUrl)) {
    throw new AiError('config', '엔드포인트 주소는 https:// URL(또는 로컬 localhost)이어야 합니다.');
  }
  if (!model) {
    throw new AiError('config', '사용할 모델 이름을 입력해 주세요.');
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (settings.apiKey.trim()) headers.Authorization = `Bearer ${settings.apiKey.trim()}`;
  return {
    url: buildOpenAiUrl(baseUrl),
    headers,
    body: {
      model,
      temperature: 0.7,
      messages: [
        { role: 'system', content: req.system },
        { role: 'user', content: req.user },
      ],
    },
  };
}

export function extractResponseText(provider: ProviderId, data: unknown): string {
  const obj = (data ?? {}) as Record<string, any>;
  if (provider === 'openai' || provider === 'compatible') {
    const content = obj.choices?.[0]?.message?.content;
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      const joined = content
        .map((part) => (typeof part === 'string' ? part : typeof part?.text === 'string' ? part.text : ''))
        .join('');
      if (joined) return joined;
    }
    throw new AiError('schema', '모델 응답에서 텍스트를 찾지 못했습니다.');
  }
  if (provider === 'anthropic') {
    if (Array.isArray(obj.content)) {
      const joined = obj.content
        .filter((block: any) => block?.type === 'text' && typeof block.text === 'string')
        .map((block: any) => block.text as string)
        .join('');
      if (joined) return joined;
    }
    throw new AiError('schema', '모델 응답에서 텍스트를 찾지 못했습니다.');
  }
  if (provider === 'gemini') {
    const candidate = obj.candidates?.[0];
    const parts = candidate?.content?.parts;
    if (Array.isArray(parts)) {
      const joined = parts
        .filter((p: any) => typeof p?.text === 'string')
        .map((p: any) => p.text as string)
        .join('');
      if (joined) return joined;
    }
    const reason = candidate?.finishReason || obj.promptFeedback?.blockReason;
    throw new AiError('schema', `모델 응답에서 텍스트를 찾지 못했습니다.${reason ? ` (${String(reason)})` : ''}`);
  }
  throw new AiError('schema', '알 수 없는 공급자입니다.');
}

function statusToError(status: number, detail: string, apiKey: string): AiError {
  const safeDetail = redactSecret(detail, apiKey.trim());
  const suffix = safeDetail ? ` — ${safeDetail}` : '';
  if (status === 401) return new AiError('auth', `인증에 실패했습니다(401). API 키를 확인해 주세요.${suffix}`, status);
  if (status === 403) return new AiError('forbidden', `접근이 거부되었습니다(403). 키 권한·요금제·CORS 설정을 확인해 주세요.${suffix}`, status);
  if (status === 429) return new AiError('rate_limit', `요청 한도를 초과했습니다(429). 잠시 후 다시 시도해 주세요.${suffix}`, status);
  return new AiError('http', `모델 호출에 실패했습니다(${status}).${suffix}`, status);
}

async function readErrorDetail(res: Response): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return '';
    try {
      const data = JSON.parse(text) as Record<string, any>;
      const message = data?.error?.message ?? data?.message ?? data?.error;
      if (typeof message === 'string') return message.slice(0, 300);
    } catch {
      /* plain text body */
    }
    return text.slice(0, 300);
  } catch {
    return '';
  }
}

/** Call a live provider directly from the browser. Never logs the key. */
export async function callModel(settings: AiSettings, req: ModelRequest): Promise<string> {
  const parts = buildProviderRequest(settings, req);
  const fetchImpl = req.fetchImpl ?? fetch;
  const signal = req.signal;

  if (signal?.aborted) throw new AiError('aborted', '생성이 취소되었습니다.');

  let res: Response;
  try {
    res = await fetchImpl(parts.url, {
      method: 'POST',
      headers: parts.headers,
      body: JSON.stringify(parts.body),
      signal,
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
  } catch (error) {
    if (signal?.aborted || (error as { name?: string })?.name === 'AbortError') {
      throw new AiError('aborted', '생성이 취소되었습니다.');
    }
    throw new AiError(
      'network',
      '네트워크 오류로 모델에 연결하지 못했습니다. 연결 상태와 공급자의 브라우저 CORS 지원을 확인해 주세요.',
    );
  }

  if (!res.ok) {
    throw statusToError(res.status, await readErrorDetail(res), settings.apiKey);
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch (error) {
    if (signal?.aborted) throw new AiError('aborted', '생성이 취소되었습니다.');
    throw new AiError('schema', '모델 응답을 JSON으로 읽지 못했습니다.');
  }
  return extractResponseText(settings.provider, data);
}

export function describeAiError(error: unknown): string {
  if (error instanceof AiError) return error.message;
  if (error instanceof Error) return error.message;
  return '알 수 없는 오류가 발생했습니다.';
}
