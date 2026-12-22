'use client';
import { useState } from 'react';
import s from './report.module.css';

export function Tools({ say }: { say: string }) {
  const [label, setLabel] = useState('요약 문장 복사');
  const copy = () => navigator.clipboard?.writeText(say).then(() => setLabel('복사했어요'), () => setLabel('복사하지 못했어요'));
  return (
    <div className={s.tools}>
      <button type="button" onClick={copy}><span role="status">{label}</span></button>
      <button type="button" className={s.dark} onClick={() => window.print()}>PDF로 저장</button>
    </div>
  );
}
