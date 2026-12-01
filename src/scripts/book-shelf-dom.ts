/** Physical books outside the current case remain inert, then are reused. */
export function createShelfDOM(root: HTMLElement) {
  const shelf = root.querySelector<HTMLElement>('.shelves')!;
  const slots = new Map<string, HTMLElement>();
  const templates = new Map(
    Array.from(
      root.querySelectorAll<HTMLTemplateElement>('[data-volume-template]'),
    ).map((template) => [template.dataset.volumeTemplate!, template] as const),
  );
  const controls = new Map<string, HTMLButtonElement[]>();
  const register = (button: HTMLButtonElement) => {
    const id = button.dataset.book!;
    controls.set(id, [...(controls.get(id) || []), button]);
    button.disabled = false;
  };
  root.querySelectorAll<HTMLButtonElement>('[data-book]').forEach(register);
  shelf
    .querySelectorAll<HTMLElement>('[data-slot]')
    .forEach((slot) => slots.set(slot.dataset.slot!, slot));
  let visible = Array.from(slots.values());
  return {
    controls,
    slot: (id: string) => slots.get(id),
    visible: () => visible,
    mount(ids: string[]) {
      if (ids.join('|') === visible.map((slot) => slot.dataset.slot).join('|'))
        return false;
      const next = ids.map((id) => {
        let slot = slots.get(id);
        if (!slot) {
          const template = templates.get(id)!;
          slot = template.content.firstElementChild as HTMLElement;
          slots.set(id, slot);
          register(slot.querySelector<HTMLButtonElement>('.spine')!);
          template.remove();
          templates.delete(id);
        }
        slot.hidden = false;
        return slot;
      });
      shelf.replaceChildren(...next);
      visible = next;
      return true;
    },
  };
}
