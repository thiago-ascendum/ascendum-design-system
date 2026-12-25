import { FilterBar } from '../../src/components/FilterBar.jsx';

export default {
  title: 'Components/Filter Bar',
  component: FilterBar,
  tags: ['autodocs'],
  args: { count: 'Showing 12 of 86 case studies', activeFilters: true },
  parameters: {
    ds: {
      lead: 'Search, a filter button and the result count for a long list.',
      group: 'Organisms',
      figma: '1244:8105',
      code: 'src/components/FilterBar.jsx',
      when: [
        ['A long list', 'Case studies, news or any list worth searching.'],
      ],
      use: ['Place it right above the list it filters.', 'Say how many results are showing.'],
      avoid: ['Hiding the filters that are active.', 'Using it for a list of fewer than ten items.'],
      tokens: [
        ['size/container', '--container-width', 'Widest it gets'],
        ['space/2xs', '--space-2xs', 'Between rows and controls'],
        ['space/3xs', '--space-3xs', 'Between badges'],
        ['font-size/body', '--text-body-size', 'Count'],
        ['on-surface-variant', '--on-surface-variant', 'Count'],
      ],
      a11y: ['A search form. Search Bar and both buttons bring their own focus ring.', 'The result count is a status, so a change is announced.'],
      open: ['The filter panel itself is not drawn. Drawer can hold it.'],
    },
  },
};

export const Default = {};
export const NoActiveFilters = { args: { activeFilters: false, count: 'Showing 86 case studies' } };

export const InUse = {
  name: 'In use: above a list',
  decorators: [],
  render: () => (
    <FilterBar activeFilters={['Healthcare']} count="Showing 9 of 86 case studies" />
  ),
};
