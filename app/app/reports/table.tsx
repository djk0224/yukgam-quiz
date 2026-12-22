import { Shape } from '@/lib/icon';
import type { Crowd, Row } from '@/lib/report';
import { SIX } from '@/lib/rules';
import s from './report.module.css';

/** 로고 모양은 쪽마다 한 번만 보내고, 표에서는 그 모양을 불러 쓴다 */
export const Logos = () => <svg className={s.sprite} aria-hidden="true">{SIX.map((a, i) => <symbol key={a} id={`ai-${i}`} viewBox={a.startsWith('네이버') ? '-3 -3 30 30' : '0 0 24 24'}><Shape ai={a} /></symbol>)}</svg>;
/** 진한 로고가 말한 AI */
export const Six = ({ ais }: { ais: string[] }) => <>{SIX.map((a, i) => <span key={a} className={ais.includes(a) ? s.y : s.x}><svg aria-hidden="true"><use href={`#ai-${i}`} /></svg></span>)}</>;

/** 사람들이 떠올린 답과 AI가 말한 답을 세 묶음으로 나눈 표. 사람 수가 아직 적으면 AI 쪽만 보여 준다 */
export function Compare({ unit, crowd, open = true }: { unit: string; crowd: Crowd; open?: boolean }) {
  const top = Math.max(1, ...crowd.rows.map((r) => r.people)), logos = crowd.rows.some((r) => r.ais);
  const by = (ok: (r: Row) => boolean) => crowd.rows.filter(ok).sort((a, b) => b.people - a.people || b.n - a.n);
  const groups: [string, Row[]][] = open
    ? [['사람만 말한 답', by((r) => !r.n)], ['둘 다 말한 답', by((r) => !!r.n && !!r.people)], ['AI만 말한 답', by((r) => !!r.n && !r.people)]]
    : [['이번 주에 AI가 말하지 않은 게임', by((r) => !r.n)], ['AI 두 개 이상이 말한 게임', by((r) => !!r.n)]];
  return (
    <table className={open ? s.cmp : `${s.cmp} ${s.only}`}>
      <thead><tr><th scope="col">{unit}</th>{open && <th scope="col" colSpan={2}>떠올린 사람</th>}<th scope="col" colSpan={2} className={s.said}>말한 AI</th></tr></thead>
      <tbody>
        {groups.filter(([, rows]) => rows.length).flatMap(([g, rows]) => [
          <tr key={g} className={s.grp}><th colSpan={5} scope="colgroup">{g}</th></tr>,
          ...rows.map((r) => (
            <tr key={g + r.name}>
              <th scope="row">{r.name}</th>
              {open && <><td className={s.ppl}>{r.people > 0 && <span className={s.bar} style={{ width: `${(r.people / top) * 100}%` }} />}</td><td className={`${s.num} ${s.pn}`}>{r.people}명</td></>}
              <td className={s.ais} aria-label={r.ais ? `말한 AI: ${r.ais.join(', ') || '없음'}` : undefined}>{logos && r.ais && <Six ais={r.ais} />}</td>
              <td className={`${s.num} ${s.an}`}>{r.n}개</td>
            </tr>
          )),
        ])}
      </tbody>
    </table>
  );
}
