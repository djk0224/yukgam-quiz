/** 다 푼 뒤 정답을 바로 열어 볼 곳. 가 볼 곳은 지도, 보고 듣는 것은 영상, 나머지는 검색으로 잇는다 */
export function goals(cat: string, question: string, names: string[]) {
  const video = ['볼거리', '음악', '반려동물'].includes(cat) || /크리에이터/.test(question), map = !video && cat === '여행' && !/나라/.test(question);
  const base = map ? 'https://map.naver.com/p/search/' : video ? 'https://www.youtube.com/results?search_query=' : 'https://search.naver.com/search.naver?query=';
  return { label: map ? '지도에서 보기' : video ? '영상으로 보기' : '더 찾아보기', links: names.slice(0, 6).map((name) => ({ name, href: base + encodeURIComponent(name) })) };
}
