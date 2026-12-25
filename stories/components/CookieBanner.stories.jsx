import { CookieBanner } from '../../src/components/CookieBanner.jsx';

export default {
  title: 'Components/Cookie Banner',
  component: CookieBanner,
  tags: ['autodocs'],
  args: { title: 'Cookies on this site', text: 'We use essential cookies to run the site and, with your consent, analytics cookies to improve it.' },
  parameters: {
    ds: {
      lead: 'Consent for cookies, on the inverted surface, until the person chooses.',
      group: 'Organisms',
      figma: '1244:8131',
      code: 'src/components/CookieBanner.jsx',
      when: [
        ['First visit', 'At the bottom of the page until the person chooses.'],
      ],
      use: ['Give Reject all and Accept all the same weight.', 'Keep the text to two lines.'],
      avoid: ['Blocking the page until the person chooses.', 'Hiding the link to the cookie settings.'],
      tokens: [
        ['inverse-surface', '--inverse-surface', 'Fill'],
        ['inverse-on-surface', '--inverse-on-surface', 'Title'],
        ['inverse-on-surface-variant', '--inverse-on-surface-variant', 'Text'],
        ['radius/container', '--container-radius', 'Corners'],
        ['space/xs', '--space-xs', 'Padding'],
        ['space/2xs', '--space-2xs', 'Gap'],
        ['space/3xs', '--space-3xs', 'Between buttons'],
        ['font-size/h6', '--text-h6-size', 'Title'],
        ['font-size/body', '--text-body-size', 'Text'],
      ],
      a11y: ['A region named by its title. It takes no focus by itself and does not block the page.', 'The three buttons bring their own ring.'],
      open: ['Its place on the page is not set by the component: bottom right on desktop and full width on mobile, to confirm.'],
    },
  },
};

export const Default = {};

export const InUse = {
  name: 'In use: at the bottom of a page',
  decorators: [],
  render: () => (
    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <CookieBanner />
    </div>
  ),
};
