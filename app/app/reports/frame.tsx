import Link from 'next/link';
import { Logos } from './table';
import s from './report.module.css';

export const Frame = ({ children, back = true }: { children: React.ReactNode; back?: boolean }) => (
  <main className={`sheet ${s.rp}`}>
    <Logos />
    <div className="hd">
      <Link className="gohome" href="/" aria-label="육감퀴즈 첫 화면으로"><img className="logo" src="/logo.png" width={866} height={240} alt="" /></Link>
      <Link className="back go" href={back ? '/reports' : '/'}>{back ? '보고서 목록' : '퀴즈 목록'}</Link>
    </div>
    <div className={s.in}>{children}</div>
  </main>
);
