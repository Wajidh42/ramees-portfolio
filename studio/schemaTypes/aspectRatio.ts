import { defineType } from 'sanity';
import { aspectOptions } from './categories';

export const aspectRatio = defineType({
  name: 'aspectRatio',
  title: 'Aspect ratio',
  type: 'string',
  options: {
    list: [...aspectOptions],
    layout: 'radio',
  },
});
