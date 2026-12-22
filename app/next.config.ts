import type { NextConfig } from 'next';
export default { serverExternalPackages: ['@libsql/client'], poweredByHeader: false, outputFileTracingIncludes: { '/**': ['./assets/**'] } } satisfies NextConfig;
