/** The few DOM features that js/ui/ needs, enough to create components without a browser. */
class FakeNode {
  constructor(tag) {
    Object.assign(this, { tag, attributes: {}, childNodes: [], listeners: {}, dataset: {}, style: { setProperty() {} } });
    this.classList = { add() {}, remove() {}, toggle() {} };
  }
  get id() { return this.attributes.id ?? ''; }
  set id(v) { this.attributes.id = v; }
  setAttribute(name, value) { this.attributes[name.toLowerCase()] = value; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  removeAttribute(name) { delete this.attributes[name]; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  append(...nodes) { this.childNodes.push(...nodes); }
  replaceChildren() { this.childNodes = []; }
  /** This node and everything inside it. */
  all() { return [this, ...this.childNodes.flatMap((n) => (n instanceof FakeNode ? n.all() : []))]; }
}

export function installFakeDom() {
  globalThis.Node = FakeNode;
  globalThis.document = { createElement: (tag) => new FakeNode(tag), createElementNS: (_, tag) => new FakeNode(tag) };
}
