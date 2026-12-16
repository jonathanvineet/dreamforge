/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['localhost:3000', '127.0.0.1:3000', '192.168.21.141', '192.168.21.179'],
  async redirects() {
    return [
      { source: '/quote', has: [{ type: 'query', key: 'tab', value: 'cart' }], destination: '/cart', permanent: false },
      { source: '/projects', destination: '/shop', permanent: true },
      { source: '/showcase', destination: '/shop', permanent: true },
      { source: '/get-a-quote', destination: '/quote', permanent: true },
    ];
  },
};

export default nextConfig;
