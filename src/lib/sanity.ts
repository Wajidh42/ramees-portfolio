import { SANITY_API_READ_TOKEN } from 'astro:env/server';
import { createClient, type SanityClient } from '@sanity/client';

export const apiVersion = import.meta.env.PUBLIC_SANITY_API_VERSION || '2026-02-01';

function readToken(): string | undefined {
  const token = SANITY_API_READ_TOKEN?.trim();
  return token || undefined;
}

export function isSanityConfigured(): boolean {
  const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID?.trim();
  const dataset = import.meta.env.PUBLIC_SANITY_DATASET?.trim();
  return Boolean(projectId && dataset);
}

export function sanityClient(): SanityClient | null {
  const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID?.trim();
  const dataset = import.meta.env.PUBLIC_SANITY_DATASET?.trim();
  if (!projectId || !dataset) return null;
  const token = readToken();
  return createClient({
    projectId,
    dataset,
    apiVersion,
    // A token forces the private API. Public datasets stay on the published CDN.
    useCdn: !token,
    token,
    perspective: 'published',
  });
}
