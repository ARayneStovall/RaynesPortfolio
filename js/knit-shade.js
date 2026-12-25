// How deep the yarn is in light mode: 1 is the palette as written, lower is darker.
const LIGHT_DEPTH = 0.82;

export function deepen(palette){
  return Object.fromEntries(Object.entries(palette).map(([name, hex]) =>
    [name, '#' + hex.slice(1).replace(/../g, part =>
      Math.round(parseInt(part, 16) * LIGHT_DEPTH).toString(16).padStart(2, '0'))]));
}
