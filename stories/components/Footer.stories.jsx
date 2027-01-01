import { Footer } from '../../src/components/Footer.jsx';

export default {
  title: 'Components/Footer',
  component: Footer,
  tags: ['autodocs'],
  args: { variant: 'default' },
  parameters: {
    ds: {
      lead: 'Use one footer per page. The legal bar contrasts with the links in both themes and both contexts.',
      group: 'Organisms',
      figma: '92:193',
      code: 'src/components/Footer.jsx',
      sample: {},
      use: ['Keep three link groups or fewer.', 'End every page with it.'],
      avoid: ['Putting a call to action in the footer.', 'Use the same background for links and legal text.'],
      tokens: [
        ['ctx/surface', '--ctx-surface', 'Links area fill'],
        ['ctx/on-surface', '--ctx-on-surface', 'Links'],
        ['ctx/on-surface-variant', '--ctx-on-surface-variant', 'Group titles'],
        ['ctx/inverse-surface', '--ctx-inverse-surface', 'Legal bar background'],
        ['ctx/inverse-on-surface', '--ctx-inverse-on-surface', 'Logo'],
        ['ctx/inverse-on-surface-variant', '--ctx-inverse-on-surface-variant', 'Legal text'],
        ['space/md', '--space-md', 'Side padding: 96'],
        ['space/sm', '--space-sm', 'Top and bottom padding of the links: 48'],
        ['space/xs', '--space-xs', 'Legal padding above and below: 32 on desktop, 24 on mobile. The row grows when text wraps.'],
        ['space/2xs', '--space-2xs', 'Gap between a column heading and its links: 16'],
        ['space/3xs', '--space-3xs', 'Gap between links, and between wrapped legal lines: 8'],
      ],
      open: ['Is this the website footer or a tool footer? The audit asks the same of the menu.'],
    },
  },
};

export const Default = {};

export const ThemeMatrix = {
  name: 'In use: four footer combinations',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div style={{ paddingBlock: 'var(--space-sm)' }}>
      {['light', 'dark'].map(theme => (
        <div key={theme} data-theme={theme} style={{
          background: 'var(--surface)', color: 'var(--on-surface)',
          // Nested Light scopes also set desktop spacing. Keep the viewport spacing.
          '--space-md': 'inherit', '--space-sm': 'inherit', '--space-xs': 'inherit', '--space-2xs': 'inherit',
        }}>
          {['default', 'inverted'].map(context => (
            <div key={context} data-context={context}>
              <h3 className="sb-label" style={{ padding: 'var(--space-2xs)', margin: 0 }}>
                {theme === 'light' ? 'Light' : 'Dark'} · {context === 'default' ? 'Default' : 'Inverted'}
              </h3>
              <Footer aria-label={theme + ' ' + context} />
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
};

export const InUse = {
  name: 'In use: the end of a page',
  render: () => <Footer />,
};

export const OnDark = {
  name: 'Inverted context',
  render: () => (
    <div data-context="inverted">
      <Footer />
    </div>
  ),
};
