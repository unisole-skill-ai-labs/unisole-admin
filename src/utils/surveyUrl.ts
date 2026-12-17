/**
 * Resolves the public form URL dynamically based on environment:
 * - Production: https://unisole.org/forms/:slug
 * - Staging: https://stg.unisole.org/forms/:slug
 * - Local: uses VITE_SEO_URL or VITE_PUBLIC_SITE_URL or defaults to localhost:5180
 */
export function getSurveyPublicUrl(slug?: string): string {
  const envUrl = (import.meta as any).env?.VITE_SEO_URL || (import.meta as any).env?.VITE_PUBLIC_SITE_URL;
  if (envUrl) {
    const cleanBase = envUrl.replace(/\/$/, "");
    return slug ? `${cleanBase}/forms/${slug}` : `${cleanBase}/forms`;
  }

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    // Staging environment check
    if (host.includes("stg") || host.includes("staging")) {
      return slug ? `https://stg.unisole.org/forms/${slug}` : `https://stg.unisole.org/forms`;
    }
    // Production environment check (non-localhost)
    if (!host.includes("localhost") && !host.includes("127.0.0.1") && !host.includes("0.0.0.0")) {
      return slug ? `https://unisole.org/forms/${slug}` : `https://unisole.org/forms`;
    }
  }

  // Local development fallback
  const port = (import.meta as any).env?.VITE_SEO_PORT || "5180";
  return slug ? `http://localhost:${port}/forms/${slug}` : `http://localhost:${port}/forms`;
}
