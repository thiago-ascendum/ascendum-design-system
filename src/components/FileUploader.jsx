import { useState, useRef } from 'react';
import PropTypes from 'prop-types';
import { Button } from './Button.jsx';
import { ProgressBar } from './ProgressBar.jsx';
import './FileUploader.css';

const PlusIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 5v22M5 16h22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" /></svg>
);
const WarningIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M16 4L29 27H3L16 4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="miter" /><path d="M16 12v8M16 23v2" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);
const CheckIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M5 17l7 7L27 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" /></svg>
);

/**
 * A drop zone for adding files. It says what is accepted, and when an upload fails it says why and offers Try again.
 * It also shows one file while it uploads and once it is uploaded. The file list and the upload itself live in code,
 * outside this component. Pass the file as value and the failure reason as children.
 * Props mirror the Figma component: State. Active is also set while a file is dragged over the zone.
 */
export function FileUploader({ state = 'idle', value, children, onChange, onClick, ...rest }) {
  const [dragging, setDragging] = useState(false);
  const input = useRef(null);
  const disabled = state === 'disabled';
  const uploading = state === 'uploading';
  const uploaded = state === 'uploaded';
  const shown = dragging && (state === 'idle' || uploaded) ? 'active' : state;
  const error = shown === 'error';
  // With no value it draws the Figma example.
  const { name = 'project-brief.pdf', size = '2.4 MB', progress = 40 } = value || {};
  const hasFile = shown === 'uploading' || shown === 'uploaded';
  const browse = (label) => (
    <button type="button" className="ds-file-uploader__browse" disabled={disabled} onClick={() => input.current && input.current.click()}>{label}</button>
  );
  let icon = <PlusIcon />;
  if (error) icon = <WarningIcon />;
  if (shown === 'uploaded') icon = <CheckIcon />;
  let title = 'Drop files here';
  if (error) title = 'Upload failed';
  if (hasFile) title = name;
  let text = <>or {browse('browse to choose a file')}</>;
  if (error) text = children || 'That file type is not supported.';
  if (shown === 'uploading') text = `Uploading, ${progress}%`;
  if (shown === 'uploaded') text = `Uploaded · ${size}`;
  return (
    <div
      className={`ds-file-uploader ds-file-uploader--${shown}`}
      onDragOver={(e) => { e.preventDefault(); if (!disabled && !uploading) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); if (!disabled && !uploading && onChange) onChange({ target: { files: e.dataTransfer.files } }); }}
    >
      <span className="ds-file-uploader__icon">{icon}</span>
      <p className="ds-file-uploader__title">{title}</p>
      <p className="ds-file-uploader__text">{text}</p>
      {shown === 'uploading' ? <ProgressBar value={progress} ariaLabel="Upload progress" /> : (
        <p className="ds-file-uploader__hint">{shown === 'uploaded' ? <>Drop another file or {browse('browse')}</> : 'PNG, JPG or PDF · max 10 MB'}</p>
      )}
      {error ? <Button label="Try again" style="outline" onClick={onClick} /> : null}
      <input ref={input} className="ds-file-uploader__file" type="file" tabIndex={-1} aria-label="Choose files" disabled={disabled || uploading} onChange={onChange} {...rest} />
    </div>
  );
}

FileUploader.propTypes = {
  /** Figma: State. Idle waits, Active is a file over the zone, Uploading shows the progress, Uploaded confirms the file, Error says why the upload failed and offers Try again, Disabled cannot be used. Hover and Focus come from the browser. */
  state: PropTypes.oneOf(['idle', 'active', 'error', 'uploading', 'uploaded', 'disabled']),
  /** The file shown in the Uploading and Uploaded states: its name, its size as text, and the progress from 0 to 100. */
  value: PropTypes.shape({ name: PropTypes.string, size: PropTypes.string, progress: PropTypes.number }),
  /** The reason the upload failed, shown in the Error state. */
  children: PropTypes.node,
  onChange: PropTypes.func,
  /** Called by the Try again button. */
  onClick: PropTypes.func,
};
