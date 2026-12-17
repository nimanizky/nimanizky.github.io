/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  trailingSlash: true,
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_GALLERY_ENDPOINT: process.env.NEXT_STATIC_EXPORT === 'true'
      ? 'https://nimanizky.vercel.app/api/gallery/'
      : '',
  },
  output: process.env.NEXT_STATIC_EXPORT === 'true' ? 'export' : undefined,
  ...(process.env.NEXT_STATIC_EXPORT !== 'true' && {
    async rewrites() {
      return {
        beforeFiles: [
          {
            source: '/',
            has: [{ type: 'host', value: 'sandikala.nimanizky.com' }],
            destination: '/sandikala/',
          },
        ],
      };
    },
  }),
}
