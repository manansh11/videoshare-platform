/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['multer'],
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "undici": false,
    };
    return config;
  },
}

module.exports = nextConfig