/**
 * Single source of truth for the TokenBurners legal pages. Trim does not host its own Terms,
 * Privacy Policy or Cookies pages; every link on the site comes from this constant.
 * Old on-site routes (/legal/privacy, /legal/terms, /legal/cookies) permanently redirect here
 * (see next.config.ts).
 */
export const LEGAL_LINKS = {
  privacy: { label: "Privacy policy", url: "https://tokenburners.co.in/legal/privacy-policy" },
  terms: { label: "Terms of use", url: "https://tokenburners.co.in/legal/terms-of-use" },
  cookies: { label: "Cookies notice", url: "https://tokenburners.co.in/legal/cookies-notice" },
} as const;

export const LEGAL_LIST = [LEGAL_LINKS.terms, LEGAL_LINKS.privacy, LEGAL_LINKS.cookies] as const;

/** Old Trim-hosted slugs that now redirect to the TokenBurners pages. */
export const LEGAL_REDIRECTS: { source: string; destination: string }[] = [
  { source: "/legal/terms", destination: LEGAL_LINKS.terms.url },
  { source: "/legal/privacy", destination: LEGAL_LINKS.privacy.url },
  { source: "/legal/cookies", destination: LEGAL_LINKS.cookies.url },
];
