/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@wedding-quiz/shared'],
  output: 'standalone',
};

module.exports = nextConfig;
