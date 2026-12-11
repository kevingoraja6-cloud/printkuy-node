import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/*': ['./prisma/isrgrootx1.pem'],
  },
};
export default nextConfig;
