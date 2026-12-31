import {
  AnalysisResultSchema,
  ReplyAnalysisResultSchema,
  type AnalysisResult,
  type BriefPoint,
  type ReplyAnalysisResult,
} from '../types/brief.js';
import { verifyAnalysisQuotes } from './quotes.js';
import { verifyReplyUpdates } from './reply.js';

export const CLIENT_TIMEOUT_MS = 48_000;

export class AnalyzeClientError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'AnalyzeClientError';
    this.status = status;
  }
}

async function postJson(payload: unknown): Promise<{ status: number; data: unknown }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    return { status: response.status, data };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AnalyzeClientError(
        'The request took too long and timed out. Please try again.',
        504
      );
    }
    throw new AnalyzeClientError(
      'Unable to reach the analysis service. Check your connection and try again.',
      0
    );
  } finally {
    window.clearTimeout(timer);
  }
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string') {
    return (data as { error: string }).error;
  }
  return fallback;
}

export async function requestAnalysis(text: string): Promise<AnalysisResult> {
  const { status, data } = await postJson({ mode: 'analyze', text });

  if (status < 200 || status >= 300) {
    throw new AnalyzeClientError(
      extractErrorMessage(
        data,
        status === 503
          ? 'Model is busy right now. Please wait a moment and click Retry.'
          : 'Could not analyze the request. Please try again.'
      ),
      status
    );
  }

  const parsed = AnalysisResultSchema.safeParse(data);
  if (!parsed.success) {
    throw new AnalyzeClientError('Received an unexpected analysis response format.', 502);
  }

  return verifyAnalysisQuotes(parsed.data, text);
}

export async function requestReplyAnalysis(params: {
  originalRequest: string;
  currentPoints: BriefPoint[];
  replyText: string;
}): Promise<ReplyAnalysisResult> {
  const { status, data } = await postJson({
    mode: 'reply',
    originalRequest: params.originalRequest,
    currentPoints: params.currentPoints,
    replyText: params.replyText,
  });

  if (status < 200 || status >= 300) {
    throw new AnalyzeClientError(
      extractErrorMessage(
        data,
        status === 503
          ? 'Model is busy right now. Please wait a moment and click Retry.'
          : 'Could not analyze the client reply. Please try again.'
      ),
      status
    );
  }

  const parsed = ReplyAnalysisResultSchema.safeParse(data);
  if (!parsed.success) {
    throw new AnalyzeClientError('Received an unexpected reply analysis format.', 502);
  }

  return verifyReplyUpdates(parsed.data, params.replyText, params.currentPoints);
}
