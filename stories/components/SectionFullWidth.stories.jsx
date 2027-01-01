import { SectionFullWidth } from '../../src/components/SectionFullWidth.jsx';

export default {
  title: 'Components/Section · Full Width',
  component: SectionFullWidth,
  tags: ['autodocs'],
  args: { layout: 'text-left', mediaSize: 'standard' },
  argTypes: {
    mediaSize: { control: 'inline-radio', options: ['standard', 'large'], if: { arg: 'layout', neq: 'text-only' } },
  },
  parameters: {
    layout: 'fullscreen',
    ds: {
      lead: 'Full-bleed section with four layouts: Text Left, Text Right, Text Only and Media Only.',
      group: 'Organisms',
      figma: '92:87',
      code: 'src/components/SectionFullWidth.jsx',
      use: ['Use Standard (320 px) for regular media and Large (360 px) for the former Showcase layout.', 'Choose Text Left to put the visual on the right. Text Right puts the visual first.', 'Text Only ignores media size.'],
      tokens: [
        ['component/full-width/media-standard', '--full-width-media-standard', 'Standard media height'],
        ['component/full-width/media-large', '--full-width-media-large', 'Large media height'],
      ],
      sample: {},
    },
  },
};

export const TextLeft = {};
export const TextRight = { args: { layout: 'text-right' } };
export const TextOnly = { args: { layout: 'text-only' } };
export const MediaOnly = { args: { layout: 'media-only' } };

export const LargeTextLeft = { args: { layout: 'text-left', mediaSize: 'large' } };
export const LargeTextRight = { args: { layout: 'text-right', mediaSize: 'large' } };
export const LargeMediaOnly = { args: { layout: 'media-only', mediaSize: 'large' } };

export const PageRhythm = {
  name: 'In use: alternating light and dark',
  render: () => (
    <div>
      <SectionFullWidth layout="text-left" />
      <div data-context="inverted"><SectionFullWidth layout="text-right" mediaSize="large" /></div>
      <SectionFullWidth layout="text-only" />
    </div>
  ),
};

export const OnDark = {
  name: 'Inverted, on a dark surface',
  render: () => <div data-context="inverted"><SectionFullWidth layout="text-left" /></div>,
};
