import remarkGfm from 'remark-gfm';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Send only the guideline text to the page, keeping the Figma snapshot out of the bundle.
function guidelineSource() {
  const id = 'virtual:ascendum-guidelines';
  return {
    name: 'ascendum-guidelines',
    resolveId(source) {
      if (source === id) return '\0' + id;
    },
    load(source) {
      if (source !== '\0' + id) return;
      const file = resolve('build/ds-snapshot.json');
      this.addWatchFile(file);
      const { layers } = JSON.parse(readFileSync(file, 'utf8'));
      const groups = [[], [], []];
      for (const layer of layers) {
        if (layer.type !== 'TEXT' || !layer.page.endsWith('· Foundations')) continue;
        const match = /^Guidelines \/ ([012]) \/ (\d+)$/.exec(layer.name);
        if (!match) continue;
        const group = groups[Number(match[1])];
        const index = Number(match[2]);
        const text = layer.text?.chars;
        // The Figma reader limits each text layer to 140 characters.
        if (!text || text.length >= 140 || group[index] !== undefined) {
          throw new Error('Check the length and uniqueness of ' + layer.name);
        }
        group[index] = text;
      }
      if (groups[0].length !== 2 || groups.slice(1).some(g => g.length < 4)
          || groups.some(g => Array.from(g).some(t => !t))) {
        throw new Error('Missing Figma guidelines in Foundations');
      }
      return 'export default ' + JSON.stringify(groups);
    },
  };
}

/** @type { import('@storybook/react-vite').StorybookConfig } */
const config = {
  stories: ['../stories/**/*.mdx', '../stories/**/*.stories.@(js|jsx)'],
  addons: [
    '@storybook/addon-a11y',
    {
      name: '@storybook/addon-docs',
      // Tables in the guide pages are written in Markdown.
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
  ],
  async viteFinal(vite) {
    return { ...vite, plugins: [...(vite.plugins || []), guidelineSource()] };
  },
  framework: '@storybook/react-vite',
};
export default config;
