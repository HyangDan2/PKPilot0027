import { parseImageDataUrl } from '../domain/schema';

/**
 * Google Gemini BYOK client (official REST `generateContent` contract).
 *
 * - Text generation: POST /v1beta/models/{model}:generateContent
 *   header `x-goog-api-key` (the key is never placed in a URL, log or export)
 * - Image generation: the same endpoint with
 *   generationConfig.responseModalities = ["TEXT","IMAGE"] and
 *   generationConfig.imageConfig.aspectRatio / imageSize.
 *   Generated images arrive as inlineData parts and are validated as strict
 *   raster data URLs before they can reach the editor.
 */

export const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
export const DEFAULT_TEXT_MODEL = 'gemini-3.8-flash';
export const DEFAULT_IMAGE_MODEL = 'gemini-3.1-flash-image';
export const MAX_IMAGE_SIDE = 2048;
export const MAX_RESPONSE_IMAGE_BYTES = 20_000_000;

export interface GeminiConfig {
  apiKey: string;
  textModel: string;
  imageModel: string;
}

export interface InlineImage {
  /** raster MIME type, e.g. image/png */
  mimeType: string;
  /** base64 payload WITHOUT the data: prefix */
  data: string;
}

export type AiErrorCode =
  | 'config'
  | 'auth'
  | 'forbidden'
  | 'rate_limit'
  | 'network'
  | 'aborted'
  | 'http'
  | 'schema'
  | 'blocked';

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

/** Remove the API key from any text before it reaches the UI, logs or exported data. */
export function redactSecret(text: string, secret: string): string {
  if (!secret) return text;
  const cleaned = text.split(secret).join('***');
  return cleaned.length > 400 ? `${cleaned.slice(0, 400)}…` : cleaned;
}

export function geminiModelUrl(model: string): string {
  return `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent`;
}

export interface GeminiEndpoint {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

function requireKey(config: GeminiConfig): string {
  const key = (config.apiKey ?? '').trim();
  if (!key) {
    throw new AiError('config', '설정에서 Gemini API 키를 먼저 넣어 주세요.');
  }
  return key;
}

/* ------------------------------------------------------------------ */
/* Request builders                                                    */
/* ------------------------------------------------------------------ */

export interface GeminiTextRequest {
  system: string;
  user: string;
  images?: InlineImage[];
  /** Ask the model for a JSON object (responseMimeType application/json). */
  json?: boolean;
  temperature?: number;
  model?: string;
}

export function buildGeminiTextRequest(config: GeminiConfig, req: GeminiTextRequest): GeminiEndpoint {
  const key = requireKey(config);
  const model = (req.model ?? config.textModel ?? '').trim() || DEFAULT_TEXT_MODEL;
  const parts: Array<Record<string, unknown>> = [{ text: req.user }];
  for (const image of req.images ?? []) {
    parts.push({ inlineData: { mimeType: image.mimeType, data: image.data } });
  }
  const generationConfig: Record<string, unknown> = {
    temperature: req.temperature ?? 0.85,
  };
  if (req.json !== false) generationConfig.responseMimeType = 'application/json';
  return {
    url: geminiModelUrl(model),
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': key,
    },
    body: {
      systemInstruction: { parts: [{ text: req.system }] },
      contents: [{ role: 'user', parts }],
      generationConfig,
    },
  };
}

export interface GeminiImageRequest {
  prompt: string;
  /** one of the documented imageConfig.aspectRatio presets */
  aspectRatio: string;
  /** e.g. '1K' | '2K' | '4K' (model dependent) */
  imageSize?: string;
  images?: InlineImage[];
  model?: string;
}

export function buildGeminiImageRequest(config: GeminiConfig, req: GeminiImageRequest): GeminiEndpoint {
  const key = requireKey(config);
  const model = (req.model ?? config.imageModel ?? '').trim() || DEFAULT_IMAGE_MODEL;
  const parts: Array<Record<string, unknown>> = [{ text: req.prompt }];
  for (const image of req.images ?? []) {
    parts.push({ inlineData: { mimeType: image.mimeType, data: image.data } });
  }
  const imageConfig: Record<string, unknown> = { aspectRatio: req.aspectRatio };
  if (req.imageSize) imageConfig.imageSize = req.imageSize;
  return {
    url: geminiModelUrl(model),
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': key,
    },
    body: {
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
        imageConfig,
      },
    },
  };
}

/* ------------------------------------------------------------------ */
/* Response readers                                                    */
/* ------------------------------------------------------------------ */

function asRecord(value: unknown): Record<string, any> {
  return (value ?? {}) as Record<string, any>;
}

function blockedReason(data: unknown): string | null {
  const obj = asRecord(data);
  const candidate = obj.candidates?.[0];
  const reason = candidate?.finishReason || obj.promptFeedback?.blockReason;
  if (!reason) return null;
  const text = String(reason);
  if (text === 'STOP' || text === 'MAX_TOKENS' || text === 'FINISH_REASON_UNSPECIFIED') return null;
  return text;
}

function explainBlocked(reason: string): string {
  if (/SAFETY|BLOCK|POLICY|PROHIBITED/i.test(reason)) {
    return '안전 정책상 이 요청은 처리할 수 없어요. 다른 표현으로 다시 시도해 주세요.';
  }
  return `AI가 응답을 완성하지 못했어요 (${reason}). 다시 시도해 주세요.`;
}

export function extractGeminiText(data: unknown): string {
  const obj = asRecord(data);
  const candidate = obj.candidates?.[0];
  const parts = candidate?.content?.parts;
  if (Array.isArray(parts)) {
    const joined = parts
      .filter((p: any) => typeof p?.text === 'string')
      .map((p: any) => p.text as string)
      .join('');
    if (joined.trim()) return joined;
  }
  if (obj?.error?.message) {
    throw new AiError('http', `Gemini 응답 오류: ${String(obj.error.message).slice(0, 200)}`);
  }
  const reason = blockedReason(data);
  if (reason) throw new AiError('blocked', explainBlocked(reason));
  throw new AiError('schema', 'AI가 빈 응답을 보냈어요. 다시 시도해 주세요.');
}

const DATA_URL_PREFIX = /^data:image\/(png|jpeg|webp|gif);base64,/;

export interface GeminiImageResult {
  mimeType: string;
  dataUrl: string;
  text: string | null;
}

function normalizeMime(mime: string): string {
  const lower = mime.toLowerCase();
  if (lower === 'image/jpg') return 'image/jpeg';
  return lower;
}

/**
 * Pull the first image part out of a generateContent response. The bytes are
 * validated with the same strict raster data-URL parser used for imports
 * (allowed MIME, canonical base64, magic bytes, byte ceiling) so a malformed
 * or non-raster payload can never reach the document.
 */
export function extractGeminiImage(data: unknown): GeminiImageResult {
  const obj = asRecord(data);
  const candidate = obj.candidates?.[0];
  const parts = candidate?.content?.parts;
  let text: string | null = null;
  if (Array.isArray(parts)) {
    for (const part of parts) {
      if (typeof part?.text === 'string' && part.text.trim()) {
        text = text ? `${text}\n${part.text}` : part.text;
      }
      const inline = part?.inlineData ?? part?.inline_data;
      if (inline && typeof inline.data === 'string') {
        const mime = normalizeMime(String(inline.mimeType ?? inline.mime_type ?? 'image/png'));
        if (!mime.startsWith('image/')) continue;
        const cleaned = inline.data.replace(/\s+/g, '');
        const dataUrl = `data:${mime};base64,${cleaned}`;
        const parsed = parseImageDataUrl(dataUrl);
        if (!parsed) continue;
        if (parsed.bytes.length > MAX_RESPONSE_IMAGE_BYTES) continue;
        return { mimeType: parsed.mime, dataUrl: dataUrl.replace(DATA_URL_PREFIX, `data:${parsed.mime};base64,`), text };
      }
    }
  }
  if (obj?.error?.message) {
    throw new AiError('http', `Gemini 응답 오류: ${String(obj.error.message).slice(0, 200)}`);
  }
  const reason = blockedReason(data);
  if (reason) throw new AiError('blocked', explainBlocked(reason));
  throw new AiError('blocked', '이미지를 만들지 못했어요. 다른 표현으로 다시 시도해 주세요.');
}

/* ------------------------------------------------------------------ */
/* Network calls                                                       */
/* ------------------------------------------------------------------ */

function statusToError(status: number, detail: string, apiKey: string): AiError {
  const safeDetail = redactSecret(detail, apiKey.trim());
  const suffix = safeDetail ? ` — ${safeDetail}` : '';
  if (status === 400) {
    return new AiError('config', `요청을 처리하지 못했어요. 설정의 모델 이름을 확인해 주세요.${suffix}`, status);
  }
  if (status === 401) {
    return new AiError('auth', `API 키가 올바르지 않아요. 설정에서 키를 확인해 주세요.${suffix}`, status);
  }
  if (status === 403) {
    return new AiError('forbidden', `이 키로는 요청을 보낼 수 없어요. 키 권한·결제 설정을 확인해 주세요.${suffix}`, status);
  }
  if (status === 429) {
    return new AiError('rate_limit', `요청이 몰려 잠시 멈췄어요. 잠시 후 다시 시도해 주세요.${suffix}`, status);
  }
  if (status >= 500) {
    return new AiError('http', `Google 서버가 응답하지 않았어요. 잠시 후 다시 시도해 주세요.${suffix}`, status);
  }
  return new AiError('http', `AI 요청에 실패했어요 (${status}).${suffix}`, status);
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

async function postGemini(
  endpoint: GeminiEndpoint,
  apiKey: string,
  opts: { signal?: AbortSignal; fetchImpl?: typeof fetch },
): Promise<unknown> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const signal = opts.signal;
  if (signal?.aborted) throw new AiError('aborted', '생성을 취소했어요.');

  let res: Response;
  try {
    res = await fetchImpl(endpoint.url, {
      method: 'POST',
      headers: endpoint.headers,
      body: JSON.stringify(endpoint.body),
      signal,
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
  } catch (error) {
    if (signal?.aborted || (error as { name?: string })?.name === 'AbortError') {
      throw new AiError('aborted', '생성을 취소했어요.');
    }
    throw new AiError('network', '인터넷 연결을 확인해 주세요. (네트워크 오류로 AI에 연결하지 못했어요)');
  }
  if (!res.ok) {
    throw statusToError(res.status, await readErrorDetail(res), apiKey);
  }
  try {
    return await res.json();
  } catch {
    if (signal?.aborted) throw new AiError('aborted', '생성을 취소했어요.');
    throw new AiError('schema', 'AI 응답을 읽지 못했어요. 다시 시도해 주세요.');
  }
}

export interface CallOptions {
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

export async function callGeminiText(
  config: GeminiConfig,
  req: GeminiTextRequest,
  opts: CallOptions = {},
): Promise<string> {
  const endpoint = buildGeminiTextRequest(config, req);
  const data = await postGemini(endpoint, config.apiKey, opts);
  return extractGeminiText(data);
}

export interface GeminiUsage {
  promptTokens?: number;
  candidatesTokens?: number;
  totalTokens?: number;
}

/** Token usage reported by Gemini's `usageMetadata` (absent in synthetic transports → undefined fields). */
export function extractGeminiUsage(data: unknown): GeminiUsage {
  const meta = asRecord(asRecord(data).usageMetadata);
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  return {
    promptTokens: num(meta.promptTokenCount),
    candidatesTokens: num(meta.candidatesTokenCount),
    totalTokens: num(meta.totalTokenCount),
  };
}

/** Text call that also returns the reported token usage (used for budget accounting). */
export async function callGeminiTextWithUsage(
  config: GeminiConfig,
  req: GeminiTextRequest,
  opts: CallOptions = {},
): Promise<{ text: string; usage: GeminiUsage }> {
  const endpoint = buildGeminiTextRequest(config, req);
  const data = await postGemini(endpoint, config.apiKey, opts);
  return { text: extractGeminiText(data), usage: extractGeminiUsage(data) };
}

export async function callGeminiImage(
  config: GeminiConfig,
  req: GeminiImageRequest,
  opts: CallOptions = {},
): Promise<GeminiImageResult> {
  const endpoint = buildGeminiImageRequest(config, req);
  const data = await postGemini(endpoint, config.apiKey, opts);
  return extractGeminiImage(data);
}

export function describeAiError(error: unknown): string {
  if (error instanceof AiError) return error.message;
  if (error instanceof Error) return error.message;
  return '알 수 없는 오류가 발생했어요.';
}

/** Convert an asset data URL into an inline image for a Gemini request. */
export function dataUrlToInline(dataUrl: string): InlineImage | null {
  const parsed = parseImageDataUrl(dataUrl);
  if (!parsed) return null;
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return null;
  return { mimeType: parsed.mime, data: dataUrl.slice(comma + 1) };
}
