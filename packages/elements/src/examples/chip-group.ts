export const recipientsDemo = `<ki-chip-group label="Recipients" type="input" focus-target="recipient">
  <ki-chip value="ana" removable>Ana García</ki-chip>
  <ki-chip value="luis" removable>Luis</ki-chip>
</ki-chip-group>
<ki-input id="recipient" label="Add recipient"></ki-input>`;

export const sortByDemo = `<ki-chip-group label="Sort by" type="input" reorderable>
  <ki-chip value="priority">Priority</ki-chip>
  <ki-chip value="due">Due date</ki-chip>
  <ki-chip value="owner">Owner</ki-chip>
</ki-chip-group>
<p data-sort-summary>Sorted by Priority, then Due date, then Owner.</p>`;

function addRecipient(event: KeyboardEvent): void {
  if (event.key !== 'Enter' || event.isComposing) {
    return;
  }
  const field = event.currentTarget as HTMLKiInputElement;
  const name = field.value.trim();
  event.preventDefault();
  if (!name) {
    return;
  }
  const chip = field.ownerDocument.createElement('ki-chip');
  chip.setAttribute('value', name);
  chip.setAttribute('removable', '');
  chip.textContent = name;
  field.previousElementSibling?.append(chip);
  field.value = '';
}

function updateSortSummary(event: Event): void {
  const group = event.currentTarget as HTMLKiChipGroupElement;
  const summary = group.nextElementSibling;
  if (summary) {
    const order = Array.from(group.children, (chip) => (chip.textContent || '').trim());
    summary.textContent = `Sorted by ${order.join(', then ')}.`;
  }
}

export function connectChipGroupDemos(root: ParentNode): void {
  for (const input of root.querySelectorAll<HTMLKiInputElement>(
    'ki-chip-group[focus-target] + ki-input',
  )) {
    if (input.id === input.previousElementSibling?.getAttribute('focus-target')) {
      input.addEventListener('keydown', addRecipient);
    }
  }
  for (const summary of root.querySelectorAll('ki-chip-group[reorderable] + [data-sort-summary]')) {
    summary.previousElementSibling?.addEventListener('ki-reorder', updateSortSummary);
  }
}
