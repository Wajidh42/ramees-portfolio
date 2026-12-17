import { defineArrayMember, defineField, defineType } from 'sanity';

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      initialValue: 'Ramees AK',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'tagline',
      title: 'Tagline',
      type: 'string',
      description: 'One line under the name.',
    }),
    defineField({
      name: 'bio',
      title: 'Bio',
      type: 'array',
      description: 'Two short lines in the footer.',
      of: [defineArrayMember({ type: 'string' })],
      validation: (rule) => rule.max(2),
    }),
    defineField({
      name: 'heroImage',
      title: 'Hero image',
      type: 'image',
      options: { hotspot: true },
      description: 'Still used behind the name. The current hero component keeps /hero.jpg until it is wired to this field.',
    }),
    defineField({
      name: 'heroLoopDesktop',
      title: 'Hero loop, desktop',
      type: 'mux.video',
      description: 'Optional 16:9 loop. Stored for the hero; playback is not mounted on the page yet.',
      options: { acceptedMimeTypes: ['video/*'] },
    }),
    defineField({
      name: 'heroLoopMobile',
      title: 'Hero loop, phone',
      type: 'mux.video',
      description: 'Optional 9:16 loop.',
      options: { acceptedMimeTypes: ['video/*'] },
    }),
    defineField({
      name: 'showreel',
      title: 'Showreel',
      type: 'mux.video',
      description:
        'Upload the full reel here. Watch showreel appears on the site only after this Mux asset is Ready and Site settings is published. Leave it empty to hide the button.',
      options: { acceptedMimeTypes: ['video/*'] },
    }),
    defineField({
      name: 'whatsapp',
      title: 'WhatsApp',
      type: 'string',
      description: 'Number with country code, or a full https://wa.me link.',
    }),
    defineField({
      name: 'email',
      title: 'Email',
      type: 'string',
      validation: (rule) => rule.email(),
    }),
    defineField({
      name: 'instagram',
      title: 'Instagram',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
    }),
    defineField({
      name: 'behance',
      title: 'Behance',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
    }),
    defineField({
      name: 'shareImage',
      title: 'Share image',
      type: 'image',
      options: { hotspot: true },
      description: 'Link preview image.',
    }),
  ],
  preview: {
    prepare() {
      return { title: 'Site settings' };
    },
  },
});
