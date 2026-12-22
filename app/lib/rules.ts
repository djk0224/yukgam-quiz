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

export const norm = (s: string) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');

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

/** 적은 답이 어느 답인지 찾는다. 없으면 -1. 줄여 적은 말은 한 답으로만 좁혀질 때 맞는 것으로 친다 */
export function match(list: Answer[], text: string) {
  const k = norm(text);
  if (!k) return -1;
  const exact = list.findIndex((w) => norm(w[0]) === k || w[2].includes(k));
  if (exact >= 0 || k.length < 2) return exact;
  const near = list.flatMap((w, i) => {
    const full = norm(w[0]);
    return full.startsWith(k) && k.length >= full.length * 0.3 ? [i] : [];
  });
  return near.length === 1 ? near[0] : -1;
}
