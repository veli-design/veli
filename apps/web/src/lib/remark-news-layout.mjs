// Local editorial syntax: no HTML/JSX needed in an update.
const marker = (node) =>
  node.type === 'paragraph' && node.children.length === 1 && node.children[0].type === 'text'
    ? node.children[0].value
    : '';
const wrap = (tag, children, properties = {}) => ({
  type: 'newsLayout',
  children,
  data: { hName: tag, hProperties: properties },
});

function figure(node) {
  const image =
    node?.type === 'paragraph' && node.children.length === 1 && node.children[0].type === 'image'
      ? node.children[0]
      : undefined;
  if (!image) return undefined;
  const caption = image.title;
  const img = { ...image, title: undefined };
  return wrap(
    'figure',
    [img, ...(caption ? [wrap('figcaption', [{ type: 'text', value: caption }])] : [])],
    { className: ['news-figure'] },
  );
}

export function transformNewsLayouts(tree) {
  const result = [];
  for (let index = 0; index < tree.children.length; index++) {
    const node = tree.children[index];
    const text = marker(node);
    const match = /^:::feature\{layout=["“](image-left|image-right)["”]\}$/.exec(text);
    if (!match) {
      if (text.startsWith(':::')) throw new Error('Invalid news feature directive: ' + text);
      result.push(figure(node) ?? node);
      continue;
    }
    const media = figure(tree.children[++index]);
    if (!media) throw new Error('A news feature must start with a Markdown image');
    const content = [];
    while (++index < tree.children.length && marker(tree.children[index]) !== ':::') {
      if (marker(tree.children[index]).startsWith(':::'))
        throw new Error('Nested news features are not supported');
      content.push(tree.children[index]);
    }
    if (index === tree.children.length || !content.length)
      throw new Error('A news feature needs text and a closing :::');
    result.push(
      wrap('div', [media, wrap('div', content)], { className: ['news-feature', match[1]] }),
    );
  }
  tree.children = result;
}
export function remarkNewsLayout() {
  return (tree, file) => {
    const path = String(file.path ?? file.history?.at(-1) ?? '').replaceAll('\\', '/');
    if (path.includes('/src/content/whats-new/')) transformNewsLayouts(tree);
  };
}
