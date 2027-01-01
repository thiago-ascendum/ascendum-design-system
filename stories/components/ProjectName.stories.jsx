import { useId, useRef, useState } from 'react';
import { Input } from '../../src/components/Input.jsx';
import { Badge } from '../../src/components/Badge.jsx';
import { Button } from '../../src/components/Button.jsx';
import './ProjectName.css';

function ProjectName() {
  const field = useId();
  const form = useRef(null);
  const [draft, change] = useState('');
  const [preview, show] = useState('');
  const [error, warn] = useState(false);

  function submit(event) {
    event.preventDefault();
    const name = draft.trim();
    warn(!name);
    if (!name) {
      form.current.elements.namedItem('project').focus();
      return;
    }
    show(name);
  }

  return (
    <form className="project-name" onSubmit={submit} ref={form} aria-labelledby={field + '-title'}>
      <h1 id={field + '-title'}>Project details</h1>
      <label htmlFor={field}>Project name</label>
      <Input id={field} name="project" value={draft} placeholder="Project Atlas"
        state={error ? 'error' : 'default'} aria-required="true" aria-describedby={field + '-help'}
        onChange={e => { change(e.target.value); show(''); if (e.target.value.trim()) warn(false); }} />
      <div id={field + '-help'} className="project-name__help" role="alert">
        {error && 'Enter a project name.'}
      </div>
      <Button label="Preview project" type="submit" />
      <div role="status" className="project-name__result">
        {preview && <><Badge tone="success" label="Preview ready" /><strong>{preview}</strong></>}
      </div>
    </form>
  );
}

export default { title: 'Patterns/Project name', component: ProjectName, parameters: { layout: 'fullscreen' } };
export const Preview = {};
