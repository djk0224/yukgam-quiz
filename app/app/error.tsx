'use client';
import Link from 'next/link';

export default function Failed({ reset }: { reset: () => void }) {
  return (
    <main className="sheet">
      <div className="hd"><Link className="gohome" href="/" aria-label="육감퀴즈, 퀴즈 목록으로"><img className="logo" src="/logo.png" width={866} height={240} alt="" /></Link><Link className="back go" href="/">퀴즈 목록</Link></div>
      <header className="head"><div className="ask"><h1>퀴즈를 불러오지 못했어요</h1><p className="sub">잠깐 문제가 생겼어요. 조금 뒤에 다시 열어 주세요</p></div><button className="go again" type="button" onClick={() => { reset(); location.reload(); }}>다시 열기</button></header>
    </main>
  );
}
