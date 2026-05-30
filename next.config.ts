import type { NextConfig } from "next";

// Derive the production hostname from NEXT_PUBLIC_APP_URL so server actions
// work on any domain without hardcoding (localhost always included for dev).
const allowedOrigins = ["localhost:3000"];
if (process.env.NEXT_PUBLIC_APP_URL) {
  try {
    const { hostname } = new URL(process.env.NEXT_PUBLIC_APP_URL);
    if (hostname && hostname !== "localhost") allowedOrigins.push(hostname);
  } catch {
    // Malformed URL — safe to ignore, localhost still allowed
  }
}

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    serverActions: { allowedOrigins },
  },
  images: {
    remotePatterns: [
      // Cloudflare R2 (fly.io / self-hosted)
      { protocol: "https", hostname: "**.r2.cloudflarestorage.com" },
      // Vercel Blob (vercel.com deployments)
      { protocol: "https", hostname: "**.public.blob.vercel-storage.com" },
      // Custom R2 public domain (if R2_PUBLIC_URL points to a custom subdomain)
      ...(process.env.R2_PUBLIC_URL
        ? [{ protocol: "https" as const, hostname: new URL(process.env.R2_PUBLIC_URL).hostname }]
        : []),
    ],
  },
};

export default nextConfig;
