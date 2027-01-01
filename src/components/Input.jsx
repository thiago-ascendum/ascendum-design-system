import { useId, useState } from 'react';
import PropTypes from 'prop-types';
import './Input.css';

/**
 * Text field for short answers, and a textarea for longer ones. Always pair it with a visible label above the field:
 * the placeholder is an example, not a label.
 * Props mirror the Figma component: Value, Type, State.
 */
export function Input({ type = 'text', state = 'default', content, showIcon, leadingIcon, showCount, count, ...rest }) {
  const Tag = type === 'textarea' ? 'textarea' : 'input';
  const area = type === 'textarea';
  const [draft, setDraft] = useState(rest.defaultValue ?? '');
  const countId = useId();
  const counter = area && showCount;
  const icon = !area && showIcon;
  const field = (
    <Tag
      {...rest}
      type={area ? undefined : 'text'}
      className={['ds-input', rest.className].filter(Boolean).join(' ')}
      readOnly={state === 'read-only' || rest.readOnly}
      disabled={state === 'disabled' || rest.disabled}
      aria-invalid={state === 'error' ? 'true' : rest['aria-invalid']}
      aria-describedby={[rest['aria-describedby'], counter && countId].filter(Boolean).join(' ') || undefined}
      placeholder={content === 'value' ? undefined : rest.placeholder}
      onChange={event => {
        if (area) setDraft(event.target.value);
        rest.onChange?.(event);
      }}
    />
  );
  if (!counter && !icon) return field;
  const length = String(rest.value ?? draft).length;
  return (
    <div className="ds-input-wrap">
      {icon && <span className="ds-input-icon" aria-hidden="true">{leadingIcon ?? '⌕'}</span>}
      {field}
      {counter && <small id={countId}>{count ?? (rest.maxLength ? length + ' / ' + rest.maxLength : length)}</small>}
    </div>
  );
}

Input.propTypes = {
  /** Figma: Value. Text the person typed. */
  showIcon: PropTypes.bool,
  leadingIcon: PropTypes.node,
  showCount: PropTypes.bool,
  count: PropTypes.string,
  content: PropTypes.oneOf(['placeholder', 'value']),
  value: PropTypes.string,
  /** An example of a valid answer. It is not a label. */
  placeholder: PropTypes.string,
  /** Figma: Type. Text for short answers, textarea for longer ones. */
  type: PropTypes.oneOf(['text', 'textarea']),
  /** Figma: State. Error shows the error border; add a short message that says how to fix it. Hover, Focus and Filled come from the browser. */
  state: PropTypes.oneOf(['default', 'error', 'disabled', 'read-only']),
  onChange: PropTypes.func,
};
