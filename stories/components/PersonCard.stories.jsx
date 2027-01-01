import { PersonCard } from '../../src/components/PersonCard.jsx';

export default {
  title: 'Components/Person Card',
  component: PersonCard,
  tags: ['autodocs'],
  // Drawn at 320 wide in Figma. In code the card fills its column, so the story sets the width.
  decorators: [(Story, context) => (context.name.startsWith('In use') ? <Story /> : <div style={{ width: 320, maxWidth: 'calc(100vw - 2rem)' }}><Story /></div>)],
  args: { name: 'Amara Bello', role: 'Design lead', bioText: 'Amara leads design across our product work. She joined in 2019 from a product studio in Lagos.', bio: true, linkLabel: 'LinkedIn', href: 'https://www.linkedin.com/company/ascendum/' },
  parameters: {
    ds: {
      lead: 'One person: avatar, name, role, an optional short bio and a link to their profile.',
      group: 'Organisms',
      figma: '1427:10173',
      code: 'src/components/PersonCard.jsx',
      when: [
        ['Leadership and contacts', 'One card per person.'],
      ],
      use: ['Use the Avatar until an approved photograph exists.', 'Keep the bio to three lines, or hide it.'],
      avoid: ['Using it for organisations; use Key Stakeholders Card.', 'Contact details beyond one link.'],
      tokens: [
        ['surface-container', '--surface-container', 'Fill'],
        ['outline-variant', '--outline-variant', 'Border'],
        ['border-width/hairline', '--border-width-hairline', 'Border width'],
        ['radius/container', '--container-radius', 'Corners'],
        ['space/xs', '--space-xs', 'Padding (24 on mobile)'],
        ['space/2xs', '--space-2xs', 'Gap between blocks (12 on mobile)'],
        ['space/3xs', '--space-3xs', 'Name to role, and label to arrow'],
        ['component/avatar/size-lg', '--avatar-size-lg', 'Avatar'],
        ['font-size/h6', '--text-h6-size', 'Name'],
        ['font-size/body-sm', '--font-size-body-sm', 'Role'],
        ['font-size/body', '--text-body-size', 'Bio'],
        ['font-size/button', '--text-button-size', 'Link'],
        ['on-surface', '--on-surface', 'Name and link'],
        ['on-surface-variant', '--on-surface-variant', 'Role and bio'],
        ['focus', '--focus', 'Focus ring on the link'],
      ],
      a11y: ['The card is an article named by the person.', 'The avatar is hidden from assistive technology: the name is already there as a heading.', 'The link row is 24 px high. Give it room on mobile.'],
      open: [],
    },
  },
};

export const Default = {};
export const Hover = { render: args => <div data-person-preview="hover"><PersonCard {...args} /></div> };
export const Focus = { render: args => <div data-person-preview="focus"><PersonCard {...args} /></div> };
export const WithoutBio = { args: { bio: false } };

export const InUse = {
  name: 'In use: two people',
  decorators: [],
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24, width: 664, maxWidth: 'calc(100vw - 2rem)' }}>
      <PersonCard href="https://www.linkedin.com/company/ascendum/" />
      <PersonCard name="Daniel Okoye" role="Engineering manager" bio={false} href="https://www.linkedin.com/company/ascendum/" />
    </div>
  ),
};
