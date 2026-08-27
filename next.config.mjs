/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    'react-markdown',
    'remark-gfm',
    'vfile',
    'vfile-message',
    'unified',
    'bail',
    'is-plain-obj',
    'trough',
    'mdast-util-to-markdown',
    'micromark',
    'unist-util-stringify-position',
  ],
  experimental: {
    serverComponentsExternalPackages: ['pdf-parse'],
  },
  webpack: (config) => {
    config.resolve.alias.canvas = false;
    config.resolve.alias.encoding = false;
    return config;
  },
};

export default nextConfig;
