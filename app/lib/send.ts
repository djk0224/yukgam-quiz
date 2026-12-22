'use client';
/** 서버에 묻는다. 10초 안에 답이 없거나 인터넷이 끊기면 그렇게 알려 준다 */
export async function send<T>(url: string, body: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) }); }
  catch (e) { throw new Error((e as Error).name === 'TimeoutError' ? '응답이 늦어요. 한 번 더 보내 주세요' : '인터넷 연결을 확인해 주세요'); }
  const v = await r.json().catch(() => null);
  if (!r.ok || !v) throw new Error(v?.error ?? '답을 불러오지 못했어요. 잠시 뒤 다시 해 주세요');
  return v;
}
/** 휴대폰에서는 카카오톡 같은 앱을 바로 고르고, PC에서는 복사한다 */
export async function share(text: string, url: string): Promise<'' | 'copied' | 'paste'> {
  if (matchMedia('(pointer: coarse)').matches && navigator.share) { try { await navigator.share({ text, url }); } catch { /* 고르지 않고 닫음 */ } return ''; }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); return 'copied'; } catch { return 'paste'; }
}
