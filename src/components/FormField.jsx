import { useId } from 'react';
import PropTypes from 'prop-types';
import { Input } from './Input.jsx';
import './FormField.css';

/**
 * A label, an input and, only when needed, a message. Use it for every text entry in a form.
 * The message slot holds help or an error and reserves one line. The label is a real label tied to the field.
 * Props mirror the Figma component: Label, Message, Show label, Show message, Type, State.
 */
export function FormField({ label, message, showLabel = true, showMessage = true, type = 'text', state = 'default', id, ...rest }) {
  const autoId = useId();
  const fieldId = id || autoId;
  const messageId = `${fieldId}-message`;
  const hasMessage = Boolean(message) && (showMessage || state === 'error');
  const description = [rest['aria-describedby'], hasMessage && messageId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="ds-form-field">
      <label data-visible={showLabel} className={`ds-form-field__label${state === 'disabled' ? ' ds-form-field__label--disabled' : ''}`} htmlFor={fieldId}>
        {label}
      </label>
      <Input id={fieldId} type={type} state={state} {...rest} aria-describedby={description} />
      {hasMessage ? <span data-error={state === 'error'} className="ds-form-field__message" id={messageId}>{message}</span> : null}
    </div>
  );
}

FormField.propTypes = {
  /** Figma: Label. Provide a name even when the visible label is hidden. */
  label: PropTypes.string.isRequired,
  /** Figma: Message. Optional help or instructions for correcting an error. */
  message: PropTypes.string,
  /** Figma: Show label. The label stays available to assistive technology. */
  showLabel: PropTypes.bool,
  /** Figma: Show message. Toggle optional help without hiding error feedback. */
  showMessage: PropTypes.bool,
  /** Figma: Type. Text for short answers, textarea for longer ones. */
  type: PropTypes.oneOf(['text', 'textarea']),
  /** Figma: State. Error shows the border and the message. Disabled fields cannot be focused or edited. */
  state: PropTypes.oneOf(['default', 'error', 'disabled']),
  /** Ties the label to the field. A unique id is made when you leave it out. */
  id: PropTypes.string,
  placeholder: PropTypes.string,
  value: PropTypes.string,
  onChange: PropTypes.func,
};
