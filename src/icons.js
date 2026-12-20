// Keep lesson data as text and only expand known icon markers after escaping.
export function withIcons(escapedText) {
  return escapedText.replace(/^\[(star|play|check|bulb|trophy)\]/, (_, name) => icon(name));
}

export function icon(name) {
  if (!/^[a-z]+$/.test(name)) throw new Error('Invalid icon name');
  return `<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#${name}"/></svg>`;
}
