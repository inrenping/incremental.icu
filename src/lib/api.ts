import { toast } from 'sonner';

import { getAuthToken } from '@/lib/token-manager';
import { getAuthErrorMessage } from '@/lib/auth-error-message';

let lastAuthErrorToastAt = 0;
const AUTH_ERROR_TOAST_INTERVAL_MS = 5000;

// ---------------------------------------------------------------------------
// 预览模式（/preview/* 页面）
// 未登录访客的只读数据读取：请求改写到 /api/v1/demo/*（后端固定读取 user_id=1 的数据），
// 不带 Authorization 头，401/403 不弹 toast（预览页不应出现"授权失效"类提示）。
// 由预览页在挂载时 setPreviewMode(true)、卸载时 setPreviewMode(false)。
// ---------------------------------------------------------------------------
let previewMode = false;

export function setPreviewMode(enabled: boolean) {
  previewMode = enabled;
}

function rewriteForPreview(input: RequestInfo): RequestInfo {
  if (!previewMode) return input;
  if (typeof input !== 'string') return input;
  return input
    // syncRuns 在 demo 路由里叫 getSyncRuns（读接口）
    .replace('/api/v1/base/syncRuns', '/api/v1/demo/getSyncRuns')
    .replace('/api/v1/base/', '/api/v1/demo/')
    .replace('/api/v1/main/', '/api/v1/demo/')
    .replace('/api/v1/garmin/getFitnessMetrics', '/api/v1/demo/getFitnessMetrics');
}

/**
 * 每次发起请求时实时取 token（Clerk 内部有缓存，开销可忽略），
 * 不再读任何自维护的全局缓存 —— 那种缓存会在过期边界上返回 null，
 * 导致请求不带 Authorization 头而被后端判 401。
 * 预览模式下不取 token、不带 Authorization 头。
 */
async function buildHeaders(existingHeaders?: HeadersInit) {
  const headers = new Headers(existingHeaders);
  if (previewMode) {
    return headers;
  }
  const token = await getAuthToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return headers;
}

/**
 * Clerk JWT fetch wrapper.
 * Automatically attaches the Authorization header and shows a toast on 401/403
 * instead of redirecting, so users can decide when to sign in again.
 */
export async function clerkFetch(input: RequestInfo, init?: RequestInit) {
  const rewrittenInput = rewriteForPreview(input);
  const headers = await buildHeaders(init?.headers);
  const requestInit: RequestInit = { ...init, headers };

  const response = await fetch(rewrittenInput, requestInit);

  if (
    !previewMode &&
    (response.status === 401 || response.status === 403) &&
    typeof window !== 'undefined'
  ) {
    const now = Date.now();
    if (now - lastAuthErrorToastAt > AUTH_ERROR_TOAST_INTERVAL_MS) {
      lastAuthErrorToastAt = now;
      // 带上后端返回的原因，例如 "Not authenticated"（请求没带 Authorization 头）
      // 或 "无效的认证凭据"（带了头但 token 校验失败：过期 / 签名 / 用户未绑定）。
      const detail = await response
        .clone()
        .json()
        .then((body: unknown) =>
          body && typeof body === 'object' && 'detail' in body
            ? String((body as { detail: unknown }).detail)
            : undefined
        )
        .catch(() => undefined);
      // 文案走 Common.authExpired；这里是客户端 fetch，用 <I18nBridge /> 注入的格式化函数。
      toast.error(getAuthErrorMessage(response.status, detail));
    }
  }

  return response;
}

// 保留旧的 authFetch 供现有代码使用（过渡期兼容）
export async function authFetch(input: RequestInfo, init?: RequestInit) {
  return clerkFetch(input, init);
}
