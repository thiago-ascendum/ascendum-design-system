import { ContentCard } from '../../src/components/ContentCard.jsx';

export default {
  title: 'Components/Content Card',
  component: ContentCard,
  tags: ['autodocs'],
  // Drawn at 400 wide in Figma. In code the card fills its column, so the story sets the width.
  decorators: [(Story, context) => (context.name.startsWith('In use') ? <Story /> : <div style={{ width: 400, maxWidth: 'calc(100vw - 2rem)' }}><Story /></div>)],
  args: { title: 'A network of networks', text: 'A care network needed one place for its members to share what works. We built it with them.', linkLabel: 'View case study', tags: true, href: 'https://www.ascendum.com/' },
  parameters: {
    ds: {
      lead: 'A card that links to one piece of content: a case study or a news article.',
      group: 'Organisms',
      figma: '1244:8069',
      code: 'src/components/ContentCard.jsx',
      when: [
        ['A list of case studies or news', 'Each card is one item and one destination.'],
      ],
      use: ['Use one card for one case study or one article.', 'Keep the title to two lines and the summary to three.'],
      avoid: ['A button inside it; the whole card is the link.', 'Mixing cards with and without media in one row.'],
      tokens: [
        ['surface-container', '--surface-container', 'Fill'],
        ['outline-variant', '--outline-variant', 'Border'],
        ['border-width/hairline', '--border-width-hairline', 'Border width'],
        ['radius/container', '--container-radius', 'Corners'],
        ['space/xs', '--space-xs', 'Padding (24 on mobile)'],
        ['space/2xs', '--space-2xs', 'Gap between blocks (12 on mobile)'],
        ['outline', '--outline', 'Border on hover'],
        ['focus', '--focus', 'Focus ring, 2px, 4px off the edge'],
        ['outline-medium', '--outline-medium', 'Dashed media placeholder'],
        ['surface-container-low', '--surface-container-low', 'Media placeholder fill'],
        ['space/3xs', '--space-3xs', 'Gap between tags, and before the arrow'],
        ['font-size/h5', '--text-h5-size', 'Title'],
        ['font-size/body', '--text-body-size', 'Summary'],
        ['font-size/button', '--text-button-size', 'Link'],
        ['on-surface', '--on-surface', 'Title and link'],
        ['on-surface-variant', '--on-surface-variant', 'Summary'],
      ],
      a11y: ['The whole card is one link, named by its link label and described by the title.', 'Focus draws the ring around the whole card.', 'Give the image alt text. The empty placeholder is hidden from assistive technology.'],
      open: ['Hover darkens the border only. Should the media react too?', 'The media is a placeholder until photographs are supplied.'],
    },
  },
};

export const Default = {};
export const WithoutTags = { args: { tags: false } };

export const InUse = {
  name: 'In use: a row of two',
  decorators: [],
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24, width: 824, maxWidth: 'calc(100vw - 2rem)' }}>
      <ContentCard href="https://www.ascendum.com/" />
      <ContentCard title="One record per patient" tags={['Healthcare']} href="https://www.ascendum.com/" />
    </div>
  ),
};
