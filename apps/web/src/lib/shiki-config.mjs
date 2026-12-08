/** @type {import('@astrojs/markdown-remark').ShikiConfig} */
export const shikiConfig = {
  themes: { light: 'github-light', dark: 'github-dark' },
  transformers: [
    {
      pre(node) {
        const title = this.options.meta?.__raw?.match(/title="([^"]+)"/)?.[1];
        if (title) node.properties.dataCodeTitle = title;
      },
    },
  ],
};
