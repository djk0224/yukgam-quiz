// 엔진과 채점 서버가 함께 쓰는 규칙

/** [이름, 말한 AI 수, 같은 답으로 치는 표기들(정규화)] */
export type Answer = [name: string, n: number, alias: string[]];

/** 모델 버전은 자주 바뀌므로 회사로 알아본다. 여섯 개가 아닌 것은 null */
export const ai = (model: string) =>
  model.startsWith('openai/') ? 'ChatGPT'
  : model.startsWith('anthropic/') ? 'Claude'
  : model.startsWith('google/') ? 'Gemini'
  : model === 'serpapi/naver-ai-overview' ? '네이버 AI 브리핑'
  : model === 'serpapi/naver-ai-mode' ? '네이버 AI탭'
  : model === 'serpapi/google-ai-overview' ? '구글 AI 개요'
  : null;

export const SIX = ['ChatGPT', 'Claude', 'Gemini', '네이버 AI 브리핑', '네이버 AI탭', '구글 AI 개요'];
export const page = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;

/** 낱말 끝소리에 맞는 조사를 붙인다: josa('카카오톡', '을', '를') */
export const josa = (word: string, yes: string, no: string) => {
  const c = word.replace(/[^0-9A-Za-z가-힣]/g, '').at(-1) ?? '', n = c.charCodeAt(0) - 44032;
  return word + ((n >= 0 && n < 11172 ? n % 28 > 0 : /[013678lmnrLMNR]/.test(c)) ? yes : no);
};

export const norm = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
/** 한글은 초성만, 영어와 숫자는 단어의 첫 글자만 남긴다 */
export const hint = (word: string) =>
  /[가-힣]/.test(word)
    ? word.replace(/[가-힣]/g, (c) => CHO[Math.floor((c.charCodeAt(0) - 44032) / 588)])
    : word.length > 2 ? word[0] + '○'.repeat(word.length - 1) : word;

/** 긴 이름은 두 줄로 나눌 수 있게 낱말로 쪼갠다 */
export const words = (name: string) =>
  name
    .replace(/([가-힣]{2,})(해수욕장|페스티벌|수산시장|구경시장|국제시장|깡통시장|비치|브레이크|테리어|영화제|마라톤|박물관|국립공원)(?= |$)/g, '$1 $2')
    .replace(/ (\S)$/, '\u00a0$1')
    .split(' ')
    .filter(Boolean);

/** 글자를 보내지 않고도 거품 크기를 정할 수 있게 낱말의 폭만 어림한다(em) */
export const width = (word: string) =>
  Math.round([...word].reduce((w, c) => w + (/[가-힣ㄱ-ㅎ○]/.test(c) ? 0.84 : /[A-Z]/.test(c) ? 0.66 : /[a-z0-9]/.test(c) ? 0.55 : 0.26), 0.04) * 20) / 20;

/** 질문에서 "추천해 줘" 같은 꼬리를 떼어 제목으로 쓴다 */
export const brief = (q: string) =>
  q
    .replace(/( 중에)? ?(가볼 만한 거 |유명한 거 |가볼 만한 곳 )?(추천해 줘|알려줘|뭐가 있어\?|뭐 있어\?|있어\?|뭐야\?|어디야\?|누구야\?)$/, '')
    .replace(/(은|는)\??$/, '')
    .replace(/ ?(은|는) (어디야|누구인가|누구야|무엇인가)?\??$/, '');

const V = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const LIKE: Record<string, string> = { ㄲ: 'ㅋ', ㄸ: 'ㅌ', ㅃ: 'ㅍ', ㅆ: 'ㅅ', ㅉ: 'ㅊ', ㅐ: 'ㅔ', ㅒ: 'ㅔ', ㅖ: 'ㅔ', ㅙ: 'ㅚ', ㅞ: 'ㅚ', ㅟ: 'ㅣ', ㅢ: 'ㅣ' };
const SOFT: Record<string, string> = { ㅑ: 'ㅏ', ㅕ: 'ㅓ', ㅛ: 'ㅗ', ㅠ: 'ㅜ' };
/** '스코티쉬'와 '스코티시'처럼 소리가 거의 같은 표기를 하나로 본다. 글자 수는 그대로다 */
export const sound = (k: string) =>
  k.replace(/즈$/, '스').replace(/[가-힣]/g, (c) => {
    const n = c.charCodeAt(0) - 44032, a = CHO[Math.floor(n / 588)], b = V[Math.floor((n % 588) / 28)], end = n % 28;
    const x = LIKE[a] ?? a, y = LIKE[b] ?? ('ㅅㅈㅊ'.includes(x) ? SOFT[b] ?? b : b);
    return String.fromCharCode(44032 + CHO.indexOf(x) * 588 + V.indexOf(y) * 28 + ([20, 22, 23, 25].includes(end) ? 19 : end));
  });
// 답 뒤에 습관처럼 붙이는 말
const TAIL = ['도', '시', '군', '섬', '씨', '종', '팀', '요', '이요', '이에요', '예요', '입니다'];

const KIND = new Set(['영화', '드라마', '미국드라마', '애니', '애니메이션', '애니메이션영화', '만화', '웹툰', '게임', '인물', '가수', '그룹', '밴드', '배우', '도시', '시장', '브랜드', '앱', '축제', '예능']);
/** '캐슬 (드라마)'의 '드라마'처럼 종류를 밝힌 말이거나 질문에 이미 있는 말. 답의 다른 표기로 치지 않는다 */
export const common = (k: string, question: string) => KIND.has(k) || norm(question).includes(k);

/** 답에 가깝지만 어느 답인지 정할 수 없을 때 */
export const VAGUE = -2;
/**
 * 적은 답이 어느 답인지 찾는다. 없으면 -1, 더 자세히 적어야 하면 VAGUE.
 * bubbles: list의 앞에서 거품으로 나온 답의 수. 줄여 적은 말이 여러 답에 걸리면 거품에 든 답을 먼저 본다
 */
export function match(list: Answer[], text: string, bubbles = list.length, question = '') {
  const k = norm(text);
  if (!k) return -1;
  const s = sound(k), about = norm(question);
  const exact = list.findIndex((w) => norm(w[0]) === k || (w[2].includes(k) && !common(k, question)));
  if (exact >= 0) return exact;
  if (k.length < 2) return list.some((w) => norm(w[0]).startsWith(k)) ? VAGUE : -1;
  const pick = (hits: number[]) => { const top = hits.filter((i) => i < bubbles); return hits.length === 1 ? hits[0] : top.length === 1 ? top[0] : hits.length ? VAGUE : -1; };
  const find = (ok: (w: Answer) => boolean) => pick(list.flatMap((w, i) => (ok(w) ? [i] : [])));

  const same = find((w) => sound(norm(w[0])) === s || w[2].some((a) => a.length > 2 && sound(a) === s));
  if (same !== -1) return same;
  // 질문에 이미 나온 말만 적은 것은 답으로 치지 않는다
  if (about.includes(k)) return list.some((w) => norm(w[0]).includes(k)) ? VAGUE : -1;
  const start = find((w) => sound(norm(w[0])).startsWith(s));
  if (start >= 0) return k.length >= norm(list[start][0]).length * 0.3 ? start : VAGUE;
  // '엘링턴', '이글스'처럼 이름의 뒤쪽 낱말만 적은 것
  const part = find((w) => { const p = w[0].split(' ').map((x) => sound(norm(x))); return p.some((_, i) => p.some((_, j) => j >= i && p.slice(i, j + 1).join('') === s)); });
  if (part >= 0) return start === -1 && k.length > 2 ? part : VAGUE;
  if (start === VAGUE || part === VAGUE) return VAGUE;
  // '제주도', '유미의 세포들 웹툰'처럼 답 뒤에 말을 덧붙인 것
  return find((w) => { const f = norm(w[0]), rest = k.slice(f.length); return f.length > 1 && s.startsWith(sound(f)) && (TAIL.includes(rest) || (rest.length > 1 && about.includes(rest))); });
}
