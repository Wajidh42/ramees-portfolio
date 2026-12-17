import { defineType } from 'sanity';
import { categories } from './categories';

export const workCategory = defineType({
  name: 'workCategory',
  title: 'Category',
  type: 'string',
  options: {
    list: [...categories],
    layout: 'radio',
  },
});
