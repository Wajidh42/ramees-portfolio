import { orderableDocumentListDeskItem } from '@sanity/orderable-document-list';
import type { StructureResolver } from 'sanity/structure';
import { categories } from './schemaTypes/categories';

export const structure: StructureResolver = (S, context) =>
  S.list()
    .title('Content')
    .items([
      S.listItem()
        .title('Site settings')
        .id('siteSettings')
        .child(S.document().schemaType('siteSettings').documentId('siteSettings')),
      S.divider(),
      ...categories.map((category) =>
        orderableDocumentListDeskItem({
          type: 'project',
          title: category.title,
          id: `orderable-${category.value}`,
          filter: 'category == $category || secondCategory == $category',
          params: { category: category.value },
          S,
          context,
        }),
      ),
      S.divider(),
      orderableDocumentListDeskItem({
        type: 'project',
        title: 'All projects',
        id: 'orderable-all-projects',
        S,
        context,
      }),
    ]);
