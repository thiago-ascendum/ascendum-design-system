import { LocationCard } from '../../src/components/LocationCard.jsx';

export default {
  title: 'Components/Location Card',
  component: LocationCard,
  tags: ['autodocs'],
  // Drawn at 320 wide in Figma. In code the card fills its column, so the story sets the width.
  decorators: [(Story, context) => (context.name.startsWith('In use') ? <Story /> : <div style={{ width: 320, maxWidth: 'calc(100vw - 2rem)' }}><Story /></div>)],
  args: { city: 'Cincinnati, USA', address: '10290 Alliance Road\nCincinnati, OH 45242', phone: '+1 513 792 5100' },
  parameters: {
    ds: {
      lead: 'One office: city, address and phone. Use it on the contact page.',
      group: 'Organisms',
      figma: '1244:8084',
      code: 'src/components/LocationCard.jsx',
      when: [
        ['The contact page', 'One card per office.'],
      ],
      use: ['Use one card for one office.', 'Write the phone number in international format.'],
      avoid: ['Opening hours or a map here.', 'Using it for people; use Person Card.'],
      tokens: [
        ['surface-container', '--surface-container', 'Fill'],
        ['outline-variant', '--outline-variant', 'Border'],
        ['border-width/hairline', '--border-width-hairline', 'Border width'],
        ['radius/container', '--container-radius', 'Corners'],
        ['space/xs', '--space-xs', 'Padding (24 on mobile)'],
        ['space/2xs', '--space-2xs', 'Gap between blocks (12 on mobile)'],
        ['font-size/h6', '--text-h6-size', 'City'],
        ['font-size/body', '--text-body-size', 'Address and phone'],
        ['on-surface', '--on-surface', 'City and phone'],
        ['on-surface-variant', '--on-surface-variant', 'Address'],
      ],
      a11y: ['The card is an article named by the city.', 'The address is an address element.'],
    },
  },
};

export const Default = {};

export const InUse = {
  name: 'In use: two offices',
  decorators: [],
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24, width: 664, maxWidth: 'calc(100vw - 2rem)' }}>
      <LocationCard />
      <LocationCard city="Hyderabad, India" address={'Example Tower, Hitech City\nHyderabad 500081'} phone="+91 40 0000 0000" />
    </div>
  ),
};
