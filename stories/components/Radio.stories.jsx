import { Radio } from '../../src/components/Radio.jsx';

export default {
  title: 'Components/Radio',
  component: Radio,
  tags: ['autodocs'],
  args: { label: 'Monthly invoice', name: 'billing', value: 'monthly', state: 'default' },
  parameters: {
    ds: {
      sample: { name: 'figma-matrix', value: 'one' },
      lead: 'Choose one option from a short list. Every option is visible at once, and the group can start without a selection.',
      group: 'Atoms',
      figma: '32:63',
      code: 'src/components/Radio.jsx',
      when: [
        ['Selected: the chosen option', 'The ring holds a filled dot. Only one option in a list can be selected.'],
        ['Focus: a separate ring', 'Focus is a ring around the circle, so it is never mistaken for a selection.'],
        ['Disabled: unavailable for now', 'The option cannot be chosen right now. Say why in nearby text.'],
      ],
      use: ['Show every option at once, up to five.', 'Let the person choose when consent is required.', 'Give every radio in one list the same name.'],
      avoid: ['Using it with more than five options: use a Select.', 'Using it when more than one answer is allowed: use Checkbox.', 'Preselecting an answer that requires explicit consent.'],
      tokens: [
        ['outline', '--outline', 'Border of the ring'],
        ['border-width/field', '--border-width-field', 'Border weight: 1.5'],
        ['size/control', '--size-control', 'Width and height of the ring: 20'],
        ['component/radio/dot', '--radio-dot', 'Size of the selected dot: 9'],
        ['radius/pill', '--radius-pill', 'Makes the ring and the dot round'],
        ['surface-container', '--surface-container', 'Fill of the ring'],
        ['outline', '--outline', 'Colour of the selected dot'],
        ['space/control-gap', '--space-control-gap', 'Space between the ring and the label: 10'],
        ['focus', '--focus', 'Focus ring, 2px, set 2px off the circle'],
      ],
      a11y: [
        'It is a native radio inside a label, so clicking the label selects it. The drawn ring is hidden from assistive technology.',
        'Radios with the same name form one group, and the browser moves between them with the arrow keys.',
        'Wrap a list in a fieldset with a legend, as the "In use" story does, so the question is announced.',
        'The full label is a target at least 44px tall. Keep related help and error text connected to the control.',
      ],
      open: ['The design review asks whether radio buttons are used at all. No tool was checked for this.'],
      changes: ['1.1.0: Focus is a visible ring.'],
    },
  },
};

export const Unselected = {};
export const Selected = { args: { defaultChecked: true } };
export const Disabled = { args: { state: 'disabled' } };
export const DisabledSelected = { args: { state: 'disabled', defaultChecked: true } };

export const InUse = {
  name: 'In use: choosing a billing cycle',
  render: () => (
    <fieldset className="sb-card" style={{ border: 0, margin: 0 }}>
      <legend className="sb-label">How should we invoice you?</legend>
      <Radio name="cycle" value="monthly" label="Monthly invoice" defaultChecked />
      <Radio name="cycle" value="quarterly" label="Quarterly invoice" />
      <Radio name="cycle" value="annual" label="Annual invoice, paid upfront" />
      <span className="sb-help">You can change this before the next billing date.</span>
    </fieldset>
  ),
};

export const WithHelp = { args: { label: 'Send a summary of project updates every Monday', description: 'Uses the project time zone.' } };
export const WithError = { args: { errorMessage: 'Could not save this setting. Try again.' } };
