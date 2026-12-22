import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="sheet">
      <div className="hd"><Link className="gohome" href="/" aria-label="육감퀴즈, 퀴즈 목록으로"><img className="logo" src="/logo.png" width={866} height={240} alt="" /></Link><Link className="back go" href="/">퀴즈 목록</Link></div>
      <header className="head"><div className="ask"><h1>그런 퀴즈는 없어요</h1><p className="sub">주소가 바뀌었거나 내려간 퀴즈예요. 목록에서 다른 퀴즈를 골라 보세요</p></div></header>
    </main>
  );
}
