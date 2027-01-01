import { useState } from 'react';
import { FormField } from '../../src/components/FormField.jsx';
import { Button } from '../../src/components/Button.jsx';

export default {
  title: 'Components/Form Field',
  component: FormField,
  tags: ['autodocs'],
  args: { label: 'Full name', placeholder: 'Jane Smith', type: 'text', state: 'default', showLabel: true, showMessage: false, message: 'Enter your full name.' },
  decorators: [(Story) => <div style={{ width: 320 }}><Story /></div>],
  parameters: {
    ds: {
      lead: 'Use Form Field for every text entry in a form. Edit the Input inside it and turn on Show message for optional help.',
      group: 'Molecules',
      figma: '68:59',
      code: 'src/components/FormField.jsx',
      when: [
        ['Short answers', 'A single line of text: a name, an email, a team. It uses the Input component.'],
        ['Longer answers', 'Set the type to textarea for a summary or a request.'],
        ['Errors', 'Reserve one line for help or an error. With a label, allow 98px for text and 131px for a textarea. Let longer feedback wrap.'],
      ],
      use: ['Keep the label visible unless a nearby heading already names the field. Keep its accessible name.', 'Say how to fix the problem in the error message.', 'Use it for every text entry in a form.'],
      avoid: ['Using the placeholder as the label.', 'Adding help text the label already covers.', 'Error messages that only say "Invalid".'],
      tokens: [
        ['component/input/height', '--input-height', 'Single-line input inside the field'],
        ['component/form-field/gap', '--form-field-gap', 'Space between the label, the field and the message'],
        ['font-size/label', '--text-label-size', 'Label size'],
        ['on-surface', '--on-surface', 'Label colour'],
        ['font-size/caption', '--font-size-caption', 'Message size'],
        ['error', '--on-surface-error', 'Message colour'],
      ],
      a11y: [
        'The label is a real label tied to the field with for and id. A unique id is made when you leave it out.',
        'The error message is linked to the field with aria-describedby, and the field is marked aria-invalid.',
        'Focus is a 2px ring set 4px from the field, from the Input component.',
        'A disabled field cannot be focused or edited.',
      ],
    },
  },
};

export const Default = {};
export const WithHelp = { args: { showMessage: true, message: 'Use the name on your ID.' } };
export const WithHeading = {
  args: { showLabel: false },
  render: (args) => <section><h3>{args.label}</h3><FormField {...args} /></section>,
};
export const Filled = { args: { defaultValue: 'Jane Smith' } };
export const Error = { args: { state: 'error', defaultValue: 'Jane' } };
export const Disabled = { args: { state: 'disabled' } };
export const Textarea = { args: { type: 'textarea', label: 'Project summary', placeholder: 'What does the project deliver?' } };
export const TextareaError = { args: { type: 'textarea', label: 'Project summary', state: 'error', message: 'Add at least one sentence.' } };

function ValidationExample() {
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);
  const invalid = touched && !name.trim();
  return (
    <div className="sb-col">
      <FormField label="Full name" value={name} onChange={event => setName(event.target.value)}
        onBlur={() => setTouched(true)} state={invalid ? 'error' : 'default'}
        message={invalid ? 'Enter your full name.' : undefined} />
      <FormField label="Company" />
    </div>
  );
}

export const Validation = {
  name: 'Validation on blur',
  render: () => <ValidationExample />,
  parameters: { docs: { description: { story: 'Leave Full name empty and tab to Company. Return and type a name to clear the error.' } } },
};

export const InUse = {
  name: 'In use: a request form',
  render: () => (
    <form className="sb-col" style={{ width: 320 }} onSubmit={(e) => e.preventDefault()}>
      <FormField label="Work email" defaultValue="jane@" state="error" message="Enter a full address, like jane@ascendum.com." />
      <FormField label="Team" defaultValue="Platform engineering" />
      <FormField type="textarea" label="What do you need?" placeholder="Describe the request in a few sentences." />
      <div className="sb-row"><Button type="submit" label="Send request" /></div>
    </form>
  ),
};
