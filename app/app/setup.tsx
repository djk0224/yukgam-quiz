'use client';
import Link from 'next/link';
import { LinkProvider } from '@astryxdesign/core/Link';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import koKR from '@astryxdesign/core/locales/ko-KR.generated.js';

export const Setup = ({ children }: { children: React.ReactNode }) => (
  <InternationalizationProvider locale="ko-KR" messages={{ 'ko-KR': koKR }}>
    <LinkProvider component={Link}>{children}</LinkProvider>
  </InternationalizationProvider>
);
