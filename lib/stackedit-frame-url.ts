/** stackedit-js와 동일한 해시 규격 — https://github.com/benweet/stackedit.js */

export const STACKEDIT_APP_URL = "https://stackedit.io/app";

export const STACKEDIT_MESSAGE_ORIGIN = "https://stackedit.io";

function coerceStackeditHashValue(val: unknown): string {
  if (val === false || val === undefined || val === null) return "";
  return String(val);
}

export function buildStackeditAppUrl(opts: {
  /** `${protocol}//${host}` — 부모 창 원본 */
  parentOrigin: string;
  fileName: string;
  contentText: string;
  yamlProperties?: string | undefined;
  properties?: Record<string, unknown>;
}): string {
  const content = opts.contentText ?? "";

  const contentProperties =
    !opts.yamlProperties && opts.properties != null
      ? JSON.stringify(opts.properties)
      : opts.yamlProperties;

  const params = {
    origin: opts.parentOrigin,
    fileName: opts.fileName,
    contentText: content,
    contentProperties,
    silent: false,
  };

  const serializedParams = (
    Object.keys(params) as (keyof typeof params)[]
  )
    .map(
      (key) =>
        `${String(key)}=${encodeURIComponent(coerceStackeditHashValue(params[key]))}`,
    )
    .join("&");

  return `${STACKEDIT_APP_URL}#${serializedParams}`;
}
