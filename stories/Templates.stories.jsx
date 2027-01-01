import { useState, useEffect } from 'react';
import {
  Button, FormField, Checkbox, Drawer, DrawerOverlay, NavigationBar, Footer,
  FilterBar, EmptyState, ContentCard, LogoStrip, SectionHeader, SectionQuote,
  SectionFullWidth, SectionLetsConnect, PersonCard, LocationCard, Table, TableRow, Alert,
} from '../src/index.js';
import './templates.css';

export default { title: 'Templates/Ascendum', parameters: { layout: 'fullscreen' } };

const studies = [
  ['Healthcare', 'A network of networks', 'A care network needed one place for its members to share what works.'],
  ['Finance', 'Loans that close a week sooner', 'A lender replaced four tools with a single workflow.'],
  ['Retail', 'A catalogue that sells itself', 'A retailer rebuilt its product pages around customer questions.'],
  ['Manufacturing', 'One dashboard for forty plants', 'Operations leads see every line in one place.'],
  ['Accounting', 'Books closed in three days', 'An accounting firm automated its month-end checks.'],
  ['Education', 'A portal students actually use', 'A university moved enrolment to a mobile-friendly page.'],
];
const news = [
  ['Design', 'Designing for a wider audience', 'How teams can check colour, text size and keyboard access before launch.'],
  ['Research', 'What makes a useful prototype?', 'A practical guide to choosing what to test and what to leave out.'],
  ['Delivery', 'From research to a first release', 'How to turn customer interviews into a short list of priorities.'],
];
function Page({ children }) {
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const screen = window.matchMedia('(max-width: 767px)');
    const update = () => { setCompact(screen.matches); setMenu(false); };
    screen.addEventListener('change', update);
    return () => screen.removeEventListener('change', update);
  }, []);
  const close = () => setMenu(false);
  return <div className="asc-template">
    <NavigationBar variant={compact ? 'compact' : 'default'} onClick={() => setMenu(true)}
      ariaExpanded={menu} ariaControls={menu ? 'template-menu' : undefined} />
    <DrawerOverlay open={menu} onClose={close}>
      <Drawer id="template-menu" title="Menu" onClick={close}>
        <nav className="sb-col" aria-label="On this page">
          <a href="#content" onClick={close}>Page content</a>
          <a href="#connect" onClick={close}>Get in touch</a>
          <a href="#footer" onClick={close}>Footer links</a>
        </nav>
      </Drawer>
    </DrawerOverlay>
    <main id="content">{children}</main>
    <div id="connect" data-context="inverted"><SectionLetsConnect /></div>
    <div id="footer"><Footer /></div>
  </div>;
}
function Cards({ items }) {
  return <div className="asc-grid">{items.map(([group, title, text]) =>
    <ContentCard key={title} title={title} text={text} tags={[group]} />
  )}</div>;
}
export const Home = { render: () => <Page>
  <SectionHeader heading="Custom digital solutions," gradientLine="built for real business impact." />
  <div data-context="inverted"><SectionFullWidth><h2>Develop beyond</h2><p>Strategy, design and engineering under one roof.</p></SectionFullWidth></div>
  <SectionHeader level="h2" heading="Case studies" gradientLine="from the last twelve months." />
  <Cards items={studies.slice(0, 3)} />
  <LogoStrip />
  <SectionQuote author="Sarah Chen" role="VP Engineering, Northwind" />
  <SectionHeader level="h2" heading="News" gradientLine="and what we are learning." />
  <Cards items={news} />
  <SectionHeader level="h3" heading="Leadership" gradientLine="the people you will work with." />
  <div className="asc-grid"><PersonCard bio={false} /><PersonCard name="Daniel Okoye" role="Engineering manager" bio={false} /></div>
</Page> };

function Cases({ empty = false }) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(empty ? ['Healthcare', 'Finance'] : []);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const visible = studies.filter(([group,title]) =>
    filters.every(filter => filter === group) && title.toLowerCase().includes(query.toLowerCase().trim()));
  return <Page>
    <SectionHeader heading="Case studies." gradientLine="Work that moved a number." />
    <div className="asc-block">
      <FilterBar count={`Showing ${visible.length} of ${studies.length} case studies`} activeFilters={filters}
        onChange={e => setQuery(e.target.value)}
        onClick={e => e.currentTarget.value === 'filter' ? setOpen(true) : setFilters([])} />
      <DrawerOverlay open={open} onClose={close}>
        <Drawer title="Filter case studies" onClick={close}>
          <fieldset className="sb-col"><legend>Match all selected sectors</legend>
            {studies.map(([group]) => <Checkbox key={group} label={group} checked={filters.includes(group)}
              onChange={e => setFilters(e.target.checked ? [...filters, group] : filters.filter(f => f !== group))} />)}
          </fieldset>
          <Button label="Show results" onClick={close} />
        </Drawer>
      </DrawerOverlay>
    </div>
    {visible.length ? <Cards items={visible} /> : <div className="asc-block"><EmptyState title="No results found"
      text={filters.length ? 'Remove a filter or try a different search.' : 'Try a different search.'} /></div>}
  </Page>;
}
export const CaseStudies = { render: () => <Cases /> };
export const NoResults = { render: () => <Cases empty /> };

function ContactExample() {
  const [email, setEmail] = useState('alex@example');
  const [sent, setSent] = useState(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  return <Page>
    <SectionHeader heading="Contact us today" gradientLine="and we will build it together." />
    <div className="asc-block"><form className="asc-contact" onSubmit={e => { e.preventDefault(); setSent(valid); }}>
      <label className="sb-col">Solution<select className="ds-input"><option>Choose a solution</option><option>Digital solutions</option><option>Process solutions</option></select></label>
      <FormField label="Full name" defaultValue="Amara Bello" />
      <FormField label="Work email" value={email} onChange={e => { setSent(false); setEmail(e.target.value); }}
        state={valid ? 'default' : 'error'} message={valid ? '' : 'Enter a full email address.'} />
      <FormField label="Company" placeholder="Company name" />
      <FormField label="How can we help?" type="textarea" placeholder="Tell us what you are building" />
      <Button type="submit" label="Send message" />
      {sent && <Alert tone="info" title="Preview only" text="The form is valid. No message was sent." />}
    </form></div>
    <SectionHeader level="h3" heading="Our offices" gradientLine="on three continents." />
    <div className="asc-grid"><LocationCard /><LocationCard city="Sydney, Australia" address="George Street, Sydney NSW 2000" phone="" /></div>
  </Page>;
}
export const Contact = { render: () => <ContactExample /> };

function Projects() {
  const [selected, select] = useState('Retail');
  const [limit, setLimit] = useState(4);
  const rows = studies.slice(0,limit);
  return <div className="asc-block asc-table">
    <Button label={limit === 4 ? 'Add a row' : 'Remove a row'} onClick={() => setLimit(limit === 4 ? 5 : 4)} />
    <div className="asc-scroll" tabIndex={0} role="region" aria-label="Projects">
      <Table title="Projects" count={rows.length + ' items'}>
        <TableRow state="header">{['Project', 'Team', 'Status', 'Updated']}</TableRow>
        {rows.map(([team,title]) => <TableRow key={team} selected={selected === team}>
          <button type="button" aria-pressed={selected === team} onClick={() => select(team)}>{title}</button>
          <span>{team}</span><span>In review</span><span>Today</span>
        </TableRow>)}
      </Table>
    </div>
  </div>;
}
export const ProjectTable = { render: () => <Projects /> };
