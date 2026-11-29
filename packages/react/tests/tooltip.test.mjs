import assert from 'node:assert/strict';
import test from 'node:test';

// The tooltip portal is omitted from server markup. Install a DOM before React
// loads so a client render can read the hover-bridge custom property.
installTooltipTestDom();

const { createElement: h, act } = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const { Button } = await import('react-aria-components');
const { Tooltip, TooltipTrigger } = await import('@veli-design/react/tooltip');

test('published Tooltip entry supports server rendering an initially open trigger', () => {
  const html = renderToStaticMarkup(
    h(
      TooltipTrigger,
      { defaultOpen: true },
      h(Button, null, 'Help'),
      h(Tooltip, { offset: 0 }, 'Additional help'),
    ),
  );
  assert.match(html, /^<button /);
  assert.match(html, /type="button"/);
  assert.match(html, /aria-describedby="[^"]+"/);
  assert.match(html, />Help<\/button>/);
});

test('closed Tooltip leaves its server-rendered trigger without a stale description', () => {
  const html = renderToStaticMarkup(
    h(TooltipTrigger, null, h(Button, null, 'Help'), h(Tooltip, null, 'Additional help')),
  );
  assert.doesNotMatch(html, /aria-describedby/);
  assert.match(html, />Help<\/button>/);
});

test('open Tooltip bridges its offset gap and keeps consumer styles', async () => {
  const bridge = async (props) => (await renderedStyle(props))['--veli-tooltip-bridge'];

  assert.equal(await bridge(null), '9px');
  assert.equal(await bridge({ size: 'lg' }), '13px');
  assert.equal(await bridge({ offset: 0 }), '0px');

  const objectStyle = await renderedStyle({ style: { color: 'red' } });
  assert.equal(objectStyle['--veli-tooltip-bridge'], '9px');
  assert.equal(objectStyle.color, 'red');

  const functionStyle = await renderedStyle({
    style: () => ({ color: 'blue', marginTop: 2 }),
  });
  assert.equal(functionStyle['--veli-tooltip-bridge'], '9px');
  assert.equal(functionStyle.color, 'blue');
  assert.equal(functionStyle.marginTop, '2px');
});

async function renderedStyle(tooltipProps) {
  const { document } = globalThis;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const originalError = console.error;
  console.error = (...args) => {
    const message = args.map(String).join(' ');
    if (message.includes('invalid value for the')) return;
    originalError.apply(console, args);
  };

  try {
    await act(async () => {
      root.render(
        h(
          TooltipTrigger,
          { defaultOpen: true },
          h(Button, null, 'Help'),
          h(Tooltip, tooltipProps, 'Additional help'),
        ),
      );
    });

    const tooltip = findTooltip(document.body);
    assert.ok(tooltip, 'expected an open tooltip');
    assert.match(tooltip.getAttribute('class') ?? '', /before:absolute/);
    assert.match(
      tooltip.getAttribute('class') ?? '',
      /data-\[placement=top\]:before:h-\[var\(--veli-tooltip-bridge,0px\)\]/,
    );
    return { ...tooltip.style };
  } finally {
    console.error = originalError;
    await act(async () => {
      root.unmount();
    });
    host.parentNode?.removeChild(host);
  }
}

function findTooltip(node) {
  if (node?.getAttribute?.('role') === 'tooltip') return node;
  for (const child of node?.childNodes ?? []) {
    const match = findTooltip(child);
    if (match) return match;
  }
  return null;
}

function installTooltipTestDom() {
  class Node {}
  class Element extends Node {}
  class HTMLElement extends Element {}
  class SVGElement extends Element {}
  class HTMLIFrameElement extends HTMLElement {}
  class Document {}
  class ShadowRoot {}
  const listen = {
    addEventListener() {},
    removeEventListener() {},
  };

  Object.assign(globalThis, {
    Node,
    Element,
    HTMLElement,
    SVGElement,
    HTMLIFrameElement,
    Document,
    ShadowRoot,
    window: globalThis,
    innerWidth: 1024,
    innerHeight: 768,
    IS_REACT_ACT_ENVIRONMENT: true,
    screen: {
      width: 1024,
      height: 768,
      orientation: { angle: 0, type: 'landscape-primary', ...listen },
    },
    visualViewport: {
      width: 1024,
      height: 768,
      offsetLeft: 0,
      offsetTop: 0,
      pageLeft: 0,
      pageTop: 0,
      scale: 1,
      ...listen,
    },
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({
      matches: false,
      media: '',
      addListener() {},
      removeListener() {},
      ...listen,
      dispatchEvent() {
        return false;
      },
    }),
    getComputedStyle: () => ({
      getPropertyValue: () => '',
      animationName: '',
      transitionDuration: '0s',
    }),
    requestAnimationFrame: (callback) => setTimeout(callback, 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
    CSS: {
      supports: () => false,
      escape: (value) => String(value),
    },
  });

  class FakeElement extends HTMLElement {
    constructor(tag = 'div') {
      super();
      this.nodeType = 1;
      this.nodeName = String(tag).toUpperCase();
      this.tagName = this.nodeName;
      this.namespaceURI = 'http://www.w3.org/1999/xhtml';
      this.childNodes = [];
      this.attributes = {};
      this.parentNode = null;
      this.ownerDocument = null;
      this.style = {
        setProperty(name, value) {
          this[name] = value == null ? '' : String(value);
        },
        getPropertyValue(name) {
          return this[name] ?? '';
        },
        getPropertyPriority() {
          return '';
        },
        removeProperty(name) {
          const value = this[name] ?? '';
          delete this[name];
          return value;
        },
      };
    }

    appendChild(child) {
      if (child) child.parentNode = this;
      this.childNodes.push(child);
      return child;
    }

    removeChild(child) {
      this.childNodes = this.childNodes.filter((node) => node !== child);
      if (child) child.parentNode = null;
      return child;
    }

    insertBefore(child, reference) {
      if (child) child.parentNode = this;
      const index = this.childNodes.indexOf(reference);
      if (index === -1) this.childNodes.push(child);
      else this.childNodes.splice(index, 0, child);
      return child;
    }

    setAttribute(name, value) {
      this.attributes[name] = String(value);
    }

    getAttribute(name) {
      return Object.hasOwn(this.attributes, name) ? this.attributes[name] : null;
    }

    hasAttribute(name) {
      return Object.hasOwn(this.attributes, name);
    }

    removeAttribute(name) {
      delete this.attributes[name];
    }

    addEventListener() {}

    removeEventListener() {}

    getBoundingClientRect() {
      return {
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        bottom: 40,
        right: 80,
        width: 80,
        height: 40,
        toJSON() {
          return {};
        },
      };
    }

    contains(node) {
      return this === node || this.childNodes.some((child) => child?.contains?.(node));
    }

    focus() {}

    blur() {}

    closest() {
      return null;
    }

    getRootNode() {
      return document;
    }
  }

  const document = {
    nodeType: 9,
    readyState: 'complete',
    body: null,
    documentElement: null,
    defaultView: globalThis,
    activeElement: null,
    createElement(tag) {
      const element = new FakeElement(tag);
      element.ownerDocument = document;
      return element;
    },
    createElementNS(_namespace, tag) {
      return this.createElement(tag);
    },
    createTextNode(text) {
      return {
        nodeType: 3,
        nodeName: '#text',
        textContent: String(text),
        parentNode: null,
        childNodes: [],
        contains() {
          return false;
        },
        getRootNode() {
          return document;
        },
      };
    },
    addEventListener() {},
    removeEventListener() {},
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    getElementById() {
      return null;
    },
    elementFromPoint() {
      return null;
    },
  };
  document.documentElement = document.createElement('html');
  document.body = document.createElement('body');
  document.documentElement.appendChild(document.body);
  globalThis.document = document;
}
