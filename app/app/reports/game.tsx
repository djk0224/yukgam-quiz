import { gameCrowd, report as R } from '@/lib/crowd';
import { Icon } from '@/lib/icon';
import { GAME, GAME_TITLE, OPEN } from '@/lib/report';
import { josa, page as source, SIX } from '@/lib/rules';
import { Frame } from './frame';
import { Compare, Six } from './table';
import { Tools } from './tools';
import s from './report.module.css';

// 2026년 11월 15일~12월 20일의 답변을 읽고 쓴 보고서. 숫자는 engine/report.ts가 센 값, 사람 수는 지금까지 모인 값이다
const PAGES = 7, NAME = '친구랑 같이 하기 좋은 PC 게임';
const day = (w: string) => `${Number(w.slice(5, 7))}/${Number(w.slice(8))}`;
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const cut = (t: string, n: number) => (t.length > n ? `${t.slice(0, n)}…` : t);
const Sheet = ({ n, children }: { n: number; children: React.ReactNode }) => <section className={s.paper}>{n === 1 && <img className={s.plogo} src="/logo.png" width={866} height={240} alt="" />}{children}<p className={s.foot}><span>육감퀴즈 보고서 · {NAME}</span><span>{n} / {PAGES}</span></p></section>;

/** 선은 늘어나는 svg, 글자는 HTML이라 휴대폰에서도 크기가 그대로다 */
function Weeks({ friend, watch }: { friend: number[]; watch: number[] }) {
  const x = (i: number) => (i / (R.weeks.length - 1)) * 100, y = (v: number) => 100 - (v / 6) * 100;
  const line = (V: number[], c: string) => <polyline points={V.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={c} strokeWidth={3} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />;
  const dots = (V: number[], c: string) => V.map((v, i) => <i key={c + i} className={`${s.dot} ${c}`} style={{ left: `${x(i)}%`, top: `${y(v)}%` }}><b>{v}</b></i>);
  return (
    <div className={s.plot} role="img" aria-label={`롤을 말한 AI 수. e스포츠 질문은 ${watch.join(', ')}개, 친구랑 할 게임 질문은 ${friend.join(', ')}개`}>
      <div className={s.area}>
        {[0, 2, 4, 6].map((v) => <u key={v} style={{ top: `${y(v)}%` }}><s>{v}개</s></u>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{line(watch, '#6b7280')}{line(friend, '#1d3fd1')}</svg>
        {dots(watch, '')}{dots(friend, s.blue)}
      </div>
      <div className={s.weeks}>{R.weeks.map((w, i) => <span key={w} style={{ left: `${x(i)}%` }}>{day(w)}</span>)}</div>
    </div>
  );
}

export async function Game() {
  const crowd = await gameCrowd(), game = (n: string) => R.games.find((g) => g.name === n)!, lol = sum(game('롤').weeks), watch = sum(R.watch);
  const lolBy = crowd.rows.find((r) => r.name === '롤')!.people, topBy = Math.max(...crowd.rows.map((r) => r.people)), first = crowd.open && lolBy > 0 && lolBy === topBy;
  const alone = crowd.rows.filter((r) => !r.n && r.people).sort((a, b) => b.people - a.people).slice(0, 3).map((r) => r.name);
  const pick = R.games.filter((g) => g.ais.length > 1).sort((a, b) => b.ais.length - a.ais.length), most = Math.max(...R.ais.map((a) => a.versus)), best = R.ais.filter((a) => a.versus === most).map((a) => a.ai);
  const often = R.cited.again[0], blog = R.cited.again.find((u) => u.host === '네이버 블로그')!;
  const say = `${first ? '사람들은 친구랑 할 게임으로 롤을 가장 많이 떠올렸어요. 그런데 ' : ''}친구랑 할 게임을 물으면 AI 여섯 개가 6주 동안 한 답변 ${R.answers}개 가운데 롤이 나온 건 ${lol}개예요. e스포츠 대회를 물으면 ${R.answers}개 가운데 ${watch}개에 롤이 나와요. (출처: GenRank.com)`;
  return (
    <Frame>
      <Tools say={say} />
      <Sheet n={1}>
        <p className={s.meta}>{NAME} · AI 답변 2026년 11월 15일~12월 20일 주</p>
        <h1>{GAME_TITLE}</h1>
        <p className={s.lead}>{first && '사람들은 친구랑 할 게임으로 롤을 가장 많이 떠올렸어요. '}AI도 롤을 알아요. 그런데 거의 e스포츠 대회를 물을 때만 롤을 꺼내요.</p>
        <dl className={`${s.big} ${crowd.open ? '' : s.pair}`}>
          {crowd.open && <div><dt>롤을 떠올린 사람</dt><dd>{crowd.total}명 중 <b>{lolBy}명</b></dd></div>}
          <div className={s.hot}><dt>친구랑 할 게임을 물었을 때 롤이 나온 AI 답변</dt><dd>{R.answers}개 중 <b>{lol}개</b></dd></div>
          <div><dt>e스포츠 대회를 물었을 때 롤이 나온 AI 답변</dt><dd>{R.answers}개 중 <b>{watch}개</b></dd></div>
        </dl>
        <h2>먼저 읽을 네 줄</h2>
        <ol className={s.key}>
          <li><b>빠진 지 오래됐어요.</b> 6주 가운데 롤이 나온 주는 한 번뿐이에요. <span>3쪽</span></li>
          <li><b>AI는 ‘친구랑 같이’를 ‘협동’으로 알아들은 것으로 보여요.</b> 답변에 협동은 {R.words.coop}번, 대전은 {R.words.versus}번 나왔어요. <span>4쪽</span></li>
          <li><b>몇몇 글은 매주 다시 근거로 쓰여요.</b> 6주 내내 인용된 글도 있어요. <span>6쪽</span></li>
          <li><b>그 글부터 손보는 게 먼저예요.</b> 할 일을 순서대로 적었어요. <span>7쪽</span></li>
        </ol>
        <p className={s.note}>대전 게임을 알리는 마케팅 담당자가 읽도록 썼습니다.</p>
      </Sheet>

      <Sheet n={2}>
        <h2 className={s.t}>{crowd.open && alone.length ? `${josa(alone.join(', '), '은', '는')} 사람만 떠올렸어요` : '이번 주에는 롤도 배틀그라운드도 나오지 않았어요'}</h2>
        <p className={s.lead}>{crowd.open ? `퀴즈를 푼 사람 ${crowd.total}명이 AI의 답을 보기 전에 적은 답이에요. 2026년 12월 20일 주의 AI 답변과 비교했어요.` : '2026년 12월 20일 주에 친구랑 할 PC 게임을 물었을 때, 게임마다 AI 몇 개가 말했는지 셌어요.'}</p>
        <Compare unit="게임" crowd={crowd} open={crowd.open} />
        <p className={s.note}>로고는 왼쪽부터 {SIX.join(', ')}입니다. 진한 로고가 말한 AI입니다.</p>
        {!crowd.open && <p className={s.note}>사람들이 떠올린 답은 {OPEN}명이 풀면 이 표에 더해집니다. 지금까지 {crowd.total}명이 풀었습니다. <a href={`/q/${GAME}`}>퀴즈 풀기</a></p>}
      </Sheet>

      <Sheet n={3}>
        <h2 className={s.t}>이번 주만 빠진 게 아니에요</h2>
        <p className={s.lead}>같은 AI 여섯 개에게 매주 두 가지를 물은 결과예요. 질문에 따라 롤을 말한 AI 수가 이렇게 달라요.</p>
        <p className={s.leg}><span>챙겨 볼 만한 e스포츠 대회</span><span className={s.blue}>{NAME}</span></p>
        <Weeks friend={game('롤').weeks} watch={R.watch} />
        <h3>친구랑 할 게임을 물었을 때 말한 AI 수</h3>
        <table className={s.wt}>
          <thead><tr><th scope="col">게임</th>{R.weeks.map((w) => <th key={w} scope="col">{day(w).split('/')[0]}/<br />{day(w).split('/')[1]}</th>)}<th scope="col">합계</th></tr></thead>
          <tbody>{['롤', '배틀그라운드', '오버워치', '발로란트', '리썰 컴퍼니', '잇 테이크 투'].map((n) => <tr key={n}><th scope="row">{n}</th>{game(n).weeks.map((v, i) => <td key={i}>{v}</td>)}<td className={s.sum}>{sum(game(n).weeks)}</td></tr>)}</tbody>
        </table>
        <p className={s.note}>합계는 답변 {R.answers}개 가운데 그 게임이 나온 답변 수입니다. 배틀그라운드와 오버워치도 롤처럼 드물게 나왔습니다.</p>
      </Sheet>

      <Sheet n={4}>
        <h2 className={s.t}>AI는 ‘친구랑 같이’를 ‘협동’으로 알아들은 것으로 보여요</h2>
        <p className={s.lead}>6주 동안 받은 답변 {R.answers}개에서 두 낱말 묶음이 몇 번 나왔는지 셌어요.</p>
        <table className={s.word}><tbody>
          {([['협동, 협력', R.words.coop], ['대전, 경쟁, 배틀로얄', R.words.versus]] as const).map(([n, v]) => <tr key={n}><th scope="row">{n}</th><td><span className={s.bar} style={{ width: `${(v / R.words.coop) * 100}%` }} /></td><td className={s.num}>{v}번</td></tr>)}
        </tbody></table>
        <h3>이번 주에 AI 두 개 이상이 말한 게임</h3>
        <table className={s.pick}>
          <thead><tr><th scope="col">게임</th><th scope="col">말한 AI</th><th scope="col">협동 게임으로 소개한 AI</th></tr></thead>
          <tbody>{pick.map((g) => <tr key={g.name}><th scope="row">{g.name}</th><td>{g.ais.length}개</td><td>{g.coop}개</td></tr>)}</tbody>
        </table>
        <p className={s.text}>{pick.length}개 가운데 {pick.filter((g) => g.coop).length}개가 협동 게임으로 소개됐어요. 롤, 배틀그라운드, 오버워치는 친구끼리 한 팀이 되어 다른 팀과 겨루는 게임이라 이 틀에 잘 들어가지 않아요.</p>
        <p className={s.note}>이유는 답변을 읽고 추정한 것입니다. AI가 그렇게 판단했다고 밝힌 것은 아닙니다.</p>
      </Sheet>

      <Sheet n={5}>
        <h2 className={s.t}>{josa(best.join(', '), '은', '는')} 대전 게임도 말해요</h2>
        <p className={s.lead}>AI마다 먼저 꺼내는 게임과 근거로 보는 글이 달라요. 대전 게임이 나온 주는 6주 동안 롤, 배틀그라운드, 오버워치, 발로란트 가운데 하나라도 말한 주를 셌어요.</p>
        <table className={s.ait}>
          <thead><tr><th scope="col">AI</th><th scope="col">처음 말한 게임</th><th scope="col">말한 게임</th><th scope="col">대전 게임이 나온 주</th><th scope="col">근거로 본 곳</th></tr></thead>
          <tbody>{R.ais.map((a) => (
            <tr key={a.ai}><th scope="row"><span><Icon ai={a.ai} /></span>{a.ai}</th><td data-l="처음 말한 게임">{a.first}</td><td data-l="말한 게임">{a.games}개</td><td data-l="대전 게임이 나온 주">{a.versus}주</td><td data-l="근거로 본 곳">{a.source ? `${a.source.host} ${a.source.n}편${a.source.rest ? ` 외 ${a.source.rest}편` : ''}` : '근거 글을 달지 않음'}</td></tr>
          ))}</tbody>
        </table>
        <p className={s.note}>처음 말한 게임, 말한 게임 수, 근거로 본 곳은 2026년 12월 20일 주 답변 기준입니다. 답변은 물을 때마다 조금씩 달라질 수 있습니다.</p>
      </Sheet>

      <Sheet n={6}>
        <h2 className={s.t}>몇몇 글은 매주 다시 근거로 쓰여요</h2>
        <p className={s.lead}>6주 동안 근거로 쓰인 글은 {R.cited.total}편이에요. 그 가운데 4주 이상 되풀이된 글이에요.</p>
        <table className={s.rep}>
          <thead><tr><th scope="col">글</th><th scope="col">실린 곳</th><th scope="col">인용된 주</th></tr></thead>
          <tbody>{R.cited.again.map((u) => <tr key={u.url}><th scope="row"><a href={u.url}>{cut(u.title, 58)}</a></th><td>{u.host}</td><td className={s.wk}>{u.weeks}주</td></tr>)}</tbody>
        </table>
        <h3>이번 주에 근거로 쓰인 글 {R.cited.now.length}편</h3>
        <ul className={s.src} role="list">{R.cited.now.map((u) => <li key={u.url}><span className={s.six} role="img" aria-label={u.ais.join(', ')}><Six ais={u.ais} /></span><a href={u.url}>{cut(u.title, 62)}</a><em>{u.host}</em></li>)}</ul>
        <p className={s.note}>제목에 협동이 들어간 글은 {R.coopTitles}편이고, 롤이나 배틀그라운드, 오버워치가 들어간 글은 없습니다. 글의 본문까지 확인한 것은 아닙니다.</p>
      </Sheet>

      <Sheet n={7}>
        <h2 className={s.t}>이 순서로 해 보세요</h2>
        <ol className={s.todo}>
          <li><b>매주 인용되는 글 두 편부터 열어 보기</b><p><a href={often.url}>{often.host}의 추천 모음</a>은 {often.weeks}주, <a href={blog.url}>네이버 블로그 추천 글</a>은 {blog.weeks}주 인용됐어요. 우리 게임이 없으면 실을 수 있는지 글쓴이에게 물어보세요.</p></li>
          <li><b>몇 명이 한 팀인지 첫머리에 적은 소개 글 만들기</b><p>이번 주 답변 여섯 개가 모두 인원수를 적었어요. “친구 다섯 명이 한 팀”처럼 인원수로 시작하는 글이 이 질문에 맞아 보여요.</p></li>
          <li><b>무료로 시작할 수 있다면 함께 적기</b><p>이번 주 답변 {R.free}개에 ‘무료’라는 말이 나왔어요. 한 명만 사도 되는 게임이나 무료 게임을 짚어 준 답변이 많아요.</p></li>
          <li><b>다음 주 답변에서 달라졌는지 보기</b><p><a href={source(GAME)}>GenRank.com의 질문 페이지</a>에서 매주 새 답변을 볼 수 있어요.</p></li>
        </ol>
        <p className={s.note}>이렇게 하면 AI 답변이 꼭 바뀐다고 약속하지는 못합니다. 답변에서 보인 특징을 따라 정한 순서입니다.</p>
        <h3>조사 방법</h3>
        <dl className={s.way}>
          <div><dt>사람의 답</dt><dd>육감퀴즈를 푼 사람이 AI의 답을 보기 전에 적은 답입니다. 지금까지 {crowd.total}명이 풀었습니다. {OPEN}명이 되기 전에는 보고서에 넣지 않습니다.</dd></div>
          <div><dt>AI의 답</dt><dd>AI 여섯 개가 두 질문에 6주 동안 한 답변 {R.answers * 2}개입니다.</dd></div>
          <div><dt>세는 방법</dt><dd>AI가 쓴 문장에서 한글 이름, 영어 이름, 줄임말을 모두 찾았습니다. AI가 인용한 글의 제목에만 나온 것은 빼고 셌습니다. 롤은 ‘리그 오브 레전드’, ‘League of Legends’, ‘LoL’도 함께 셌습니다.</dd></div>
          <div><dt>한계</dt><dd>{crowd.open ? '퀴즈를 푼 사람만 센 것이라 모든 사람의 생각은 아닙니다.' : '정해진 두 질문의 답변만 센 것이라, 질문을 다르게 하면 결과가 달라질 수 있습니다.'}</dd></div>
        </dl>
        <p className={s.note}>출처: GenRank.com의 <a href={source(R.slug)}>친구랑 할 PC 게임 질문</a>과 <a href={source(R.other)}>e스포츠 대회 질문</a>. 세고 해석한 것은 육감퀴즈이고, GenRank.com이 보증한 내용은 아닙니다.</p>
      </Sheet>
    </Frame>
  );
}
