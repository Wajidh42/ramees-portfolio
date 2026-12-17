import { orderRankField, orderRankOrdering } from '@sanity/orderable-document-list';
import { defineArrayMember, defineField, defineType } from 'sanity';

const apiVersion = '2026-02-01';

async function videoStatus(context: {
  getClient: (options: { apiVersion: string }) => { fetch: (query: string, params: { id: string }) => Promise<string | null> };
}, ref: string | undefined): Promise<string | null> {
  if (!ref) return null;
  const client = context.getClient({ apiVersion });
  return client.fetch(`*[_id == $id][0].status`, { id: ref });
}

export const project = defineType({
  name: 'project',
  title: 'Portfolio project',
  type: 'document',
  orderings: [orderRankOrdering],
  fields: [
    orderRankField({ type: 'project' }),
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required().max(60),
    }),
    defineField({
      name: 'mediaType',
      title: 'Media',
      type: 'string',
      initialValue: 'video',
      options: {
        list: [
          { title: 'Video', value: 'video' },
          { title: 'Photos', value: 'photos' },
        ],
        layout: 'radio',
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'video',
      title: 'Video',
      type: 'mux.video',
      description: 'Publish stays blocked until Mux reports Ready.',
      hidden: ({ document }) => document?.mediaType !== 'video',
      options: {
        acceptedMimeTypes: ['video/*'],
      },
      validation: (rule) =>
        rule.custom(async (value, context) => {
          if (context.document?.mediaType !== 'video') return true;
          const ref = (value as { asset?: { _ref?: string } } | undefined)?.asset?._ref;
          if (!ref) return 'Add a video';
          const status = await videoStatus(context, ref);
          if (status === 'preparing' || status === 'waiting') return 'Video is still processing';
          if (status === 'errored') return 'Upload failed. Add the file again';
          if (status !== 'ready') return 'Wait until the video status is Ready';
          return true;
        }),
    }),
    defineField({
      name: 'photos',
      title: 'Photos',
      type: 'array',
      description: 'One set, up to 30 images. The site loads the cover first.',
      hidden: ({ document }) => document?.mediaType !== 'photos',
      of: [
        defineArrayMember({
          type: 'image',
          options: { hotspot: true },
          fields: [
            defineField({
              name: 'alt',
              title: 'Alt text',
              type: 'string',
            }),
          ],
        }),
      ],
      validation: (rule) =>
        rule.custom((value, context) => {
          if (context.document?.mediaType !== 'photos') return true;
          const count = Array.isArray(value) ? value.length : 0;
          if (count < 1) return 'Add at least one photo';
          if (count > 30) return 'Use 30 photos or fewer';
          return true;
        }),
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'workCategory',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'secondCategory',
      title: 'Second category',
      type: 'workCategory',
      validation: (rule) =>
        rule.custom((value, context) => {
          if (!value) return true;
          if (value === context.document?.category) return 'Pick a different second category';
          return true;
        }),
    }),
    defineField({
      name: 'featured',
      title: 'Featured',
      type: 'boolean',
      description: 'Shows this project in Selected.',
      initialValue: false,
    }),
    defineField({
      name: 'aspect',
      title: 'Aspect ratio',
      type: 'aspectRatio',
      description: 'Leave empty to use the video or the first photo. Set this when the frame should differ.',
    }),
    defineField({
      name: 'coverImage',
      title: 'Cover image',
      type: 'image',
      options: { hotspot: true },
      description: 'Optional. Otherwise the site uses a video frame or the first photo.',
    }),
    defineField({
      name: 'previewStart',
      title: 'Preview start',
      type: 'number',
      description: 'Seconds into the video for the poster frame.',
      initialValue: 1,
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: 'client',
      title: 'Client',
      type: 'string',
    }),
    defineField({
      name: 'year',
      title: 'Year',
      type: 'number',
      initialValue: () => new Date().getFullYear(),
      validation: (rule) => rule.integer().min(1990).max(2100),
    }),
    defineField({
      name: 'role',
      title: 'Role',
      type: 'string',
      options: {
        list: [
          { title: 'Shot', value: 'shot' },
          { title: 'Edited', value: 'edited' },
          { title: 'Both', value: 'both' },
        ],
        layout: 'radio',
      },
    }),
  ],
  preview: {
    select: {
      title: 'title',
      category: 'category',
      mediaType: 'mediaType',
      featured: 'featured',
      media: 'coverImage',
    },
    prepare({ title, category, mediaType, featured, media }) {
      const kind = mediaType === 'photos' ? 'Photos' : 'Video';
      return {
        title: title || 'Untitled project',
        subtitle: [featured ? 'Selected' : '', category, kind].filter(Boolean).join(' · '),
        media,
      };
    },
  },
});
