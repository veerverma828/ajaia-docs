import { TextSelection, type Transaction } from '@tiptap/pm/state';

/**
 * Lines joined by Shift+Enter (or pasted that way) live in one block, so a heading or list
 * would restyle all of them. This turns the line breaks around the selection into real block
 * boundaries first, so only the selected lines change.
 */
export function splitSelectedLines(tr: Transaction) {
  const { from, to, $from, $to } = tr.selection;
  if (!$from.parent.isTextblock || !$to.parent.isTextblock) return;

  // The break after the selection goes first, so positions before it stay valid.
  const after = breakRuns($to).find((run) => run.from >= to);
  if (after) tr.delete(after.from, after.to).split(after.from);

  const before = breakRuns(tr.doc.resolve(from)).filter((run) => run.to <= from).pop();
  let shift = 0;
  if (before) {
    tr.delete(before.from, before.to).split(before.from);
    shift = 2 - (before.to - before.from); // a split adds two positions
  }
  if (after || before) tr.setSelection(TextSelection.create(tr.doc, from + shift, to + shift));
}

/** Runs of consecutive line breaks inside the block, ignoring ones at its very start or end. */
function breakRuns($pos: Transaction['selection']['$from']) {
  const runs: { from: number; to: number }[] = [];
  const start = $pos.start();
  $pos.parent.forEach((child, offset) => {
    if (child.type.name !== 'hardBreak') return;
    const last = runs[runs.length - 1];
    if (last?.to === start + offset) last.to += 1;
    else runs.push({ from: start + offset, to: start + offset + 1 });
  });
  return runs.filter((run) => run.from > start && run.to < $pos.end());
}
