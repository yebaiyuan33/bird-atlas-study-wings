// The atlas uses replaceChildren with elements, fragments and text.
if (!Element.prototype.replaceChildren) {
  Object.defineProperty(Element.prototype, "replaceChildren", {
    configurable: true,
    writable: true,
    value: function (...children) {
      const fragment = this.ownerDocument.createDocumentFragment();
      fragment.append(...children);
      this.textContent = "";
      this.appendChild(fragment);
    }
  });
}
