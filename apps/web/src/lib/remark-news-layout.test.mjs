import { test } from 'node:test';
import assert from 'node:assert/strict';
import { transformNewsLayouts } from './remark-news-layout.mjs';

const paragraph = (value) => ({ type: 'paragraph', children: [{ type: 'text', value }] });
const image = () => ({
  type: 'paragraph',
  children: [{ type: 'image', url: '/example.webp', alt: 'Example', title: 'A caption' }],
});
test('standalone image becomes a full figure with accessible alt and caption', () => {
  const tree = { children: [image()] };
  transformNewsLayouts(tree);
  assert.equal(tree.children[0].data.hName, 'figure');
  assert.equal(tree.children[0].children[0].alt, 'Example');
  assert.equal(tree.children[0].children[1].data.hName, 'figcaption');
});
for (const layout of ['image-left', 'image-right']) {
  test(layout + ' keeps media and editorial text together', () => {
    const tree = {
      children: [
        paragraph(':::feature{layout="' + layout + '"}'),
        image(),
        paragraph('Content'),
        paragraph(':::'),
      ],
    };
    transformNewsLayouts(tree);
    assert.deepEqual(tree.children[0].data.hProperties.className, ['news-feature', layout]);
    assert.equal(tree.children[0].children[1].children[0].children[0].value, 'Content');
  });
}
test('malformed directives fail rather than quietly rendering broken posts', () => {
  assert.throws(() =>
    transformNewsLayouts({ children: [paragraph(':::feature{layout="image-left"}'), image()] }),
  );
  assert.throws(() =>
    transformNewsLayouts({ children: [paragraph(':::feature{layout="unknown"}')] }),
  );
});
