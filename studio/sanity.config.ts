import { visionTool } from '@sanity/vision';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { muxInput } from 'sanity-plugin-mux-input';
import { schemaTypes } from './schemaTypes';
import { structure } from './structure';

const projectId = import.meta.env.SANITY_STUDIO_PROJECT_ID || '';
const dataset = import.meta.env.SANITY_STUDIO_DATASET || 'production';

export default defineConfig({
  name: 'default',
  title: 'Ramees AK',
  projectId,
  dataset,
  plugins: [
    structureTool({ structure }),
    visionTool({ defaultApiVersion: '2026-02-01' }),
    muxInput({
      max_resolution_tier: '1080p',
      acceptedMimeTypes: ['video/*'],
    }),
  ],
  schema: {
    types: schemaTypes,
  },
});
