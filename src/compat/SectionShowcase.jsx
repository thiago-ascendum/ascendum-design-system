import { SectionFullWidth } from '../components/SectionFullWidth.jsx';

/** @deprecated Use SectionFullWidth with mediaSize="large". */
export function SectionShowcase({ medialeft = false, children }) {
  return (
    <SectionFullWidth layout={medialeft ? 'text-right' : 'text-left'} mediaSize="large">
      {children}
    </SectionFullWidth>
  );
}
