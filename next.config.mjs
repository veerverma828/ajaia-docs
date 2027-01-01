/** @type {import('next').NextConfig} */
const nextConfig = {
  // These load their own files at runtime and must not be bundled.
  serverExternalPackages: ['@electric-sql/pglite', 'happy-dom', '@tiptap/html'],
};
export default nextConfig;
