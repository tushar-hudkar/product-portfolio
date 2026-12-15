import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const isDev = process.env.NODE_ENV === "development";

// Content Security Policy: everything comes from this site, except the Fairmarq story's live
// demo, embedded from its own deployment, and General Sans for the Maayka pages, which its licence
// only lets a public repository load from Fontshare (stylesheet from api., font files from cdn.). Nothing outside this site may frame it (stops look-alike
// pages wrapping it); only the marketplace prototype may be framed, and only by this site's own
// Amazon Listing story. Next's inline bootstrap scripts need 'unsafe-inline' without nonces, and
// nonces would make every page dynamic; dev also needs 'unsafe-eval' for Fast Refresh.
const cspFor = (ancestors: string) => [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://api.fontshare.com",
  "img-src 'self' blob: data:",
  "font-src 'self' https://cdn.fontshare.com",
  "frame-src 'self' https://fairmarq.vercel.app",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  `frame-ancestors ${ancestors}`,
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: cspFor("'none'") },
  { key: "X-Frame-Options", value: "DENY" }, // frame-ancestors for older browsers
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Later rules override earlier ones for the same key.
      {
        source: "/prototype/marketplace",
        headers: [
          { key: "Content-Security-Policy", value: cspFor("'self'") },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  // Earlier versions of the marketplace prototype lived at -v2 and -v3; the one version is /prototype/marketplace.
  async redirects() {
    return [
      ...["v2", "v3"].map((v) => ({ source: `/prototype/marketplace-${v}`, destination: "/prototype/marketplace", permanent: false })),
      // The Work page is gone: the homepage shows every project and case study. Old /work links land on its work section.
      { source: "/work", destination: "/#work", permanent: true },
    ];
  },
  // 85 for the About portrait (the default 75 softens skin and hair).
  images: { qualities: [75, 85] },
  cacheComponents: true,
  partialPrefetching: true,
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"],
    rehypePlugins: ["rehype-slug"],
  },
});

export default withMDX(nextConfig);
