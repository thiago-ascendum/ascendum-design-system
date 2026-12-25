import { LogoStrip } from '../../src/components/LogoStrip.jsx';

export default {
  title: 'Components/Logo Strip',
  component: LogoStrip,
  tags: ['autodocs'],
  args: { title: 'Proudly recognised', showTitle: true },
  parameters: {
    ds: {
      lead: 'A row of client or award logos. Each slot holds one logo, in one colour.',
      group: 'Organisms',
      figma: '1244:8089',
      code: 'src/components/LogoStrip.jsx',
      when: [
        ['Proof on a marketing page', 'Clients or awards, not both.'],
      ],
      use: ['Show every logo in one colour.', 'Keep four to eight logos in a strip.'],
      avoid: ['Mixing award badges and client logos in one strip.', 'Scaling a logo by hand; fit it to its slot.'],
      tokens: [
        ['ctx/surface', '--ctx-surface', 'Fill, follows the Context mode'],
        ['ctx/on-surface', '--ctx-on-surface', 'Title'],
        ['space/sm', '--space-sm', 'Top and bottom padding'],
        ['space/md', '--space-md', 'Left and right padding'],
        ['space/xs', '--space-xs', 'Title to logos, and between slots'],
        ['space/2xs', '--space-2xs', 'Between rows when the strip wraps'],
        ['surface-container-low', '--surface-container-low', 'Placeholder fill'],
        ['outline-medium', '--outline-medium', 'Placeholder dashed border'],
        ['radius/field', '--field-radius', 'Placeholder corners'],
        ['font-size/caption', '--font-size-caption', 'Placeholder label'],
        ['font-size/h5', '--text-h5-size', 'Title'],
      ],
      a11y: ['The logos are a list in a section named by the title, also when the title is hidden.', 'Each logo needs alt text with the name of the client or award.'],
      open: ['The slots are placeholders. Real logos come from the brand owner.'],
    },
  },
};

export const Default = {};
export const WithoutTitle = { args: { showTitle: false } };

export const InUse = {
  name: 'In use: on an inverted section',
  decorators: [],
  render: () => (
    <div data-context="inverted">
      <LogoStrip />
    </div>
  ),
};
