/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  trailingSlash: true,
  env: {
    NEXT_PUBLIC_GALLERY_ENDPOINT: process.env.NEXT_STATIC_EXPORT === 'true'
      ? 'https://nurrizkyimani.vercel.com/api/gallery/'
      : '',
  },
  output: process.env.NEXT_STATIC_EXPORT === 'true' ? 'export' : undefined,
}
