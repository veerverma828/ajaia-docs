import { getSchema } from '@tiptap/core';
import { EditorState, TextSelection } from '@tiptap/pm/state';
import { describe, expect, it } from 'vitest';
import { extensions } from '@/lib/extensions';
import { splitSelectedLines } from '@/lib/split-lines';

const schema = getSchema(extensions);
const br = { type: 'hardBreak' };
const text = (t: string) => ({ type: 'text', text: t });

/** Selects `pick` inside a block holding the given lines, splits, and returns the block texts. */
function split(pick: string, content: object[]) {
  const doc = schema.nodeFromJSON({ type: 'doc', content: [{ type: 'paragraph', content }] });
  let from = 0;
  doc.descendants((node, pos) => {
    const at = node.text?.indexOf(pick) ?? -1;
    if (at >= 0) from = pos + at;
  });
  const tr = EditorState.create({ doc, selection: TextSelection.create(doc, from, from + pick.length) }).tr;
  splitSelectedLines(tr);
  const blocks: string[] = [];
  tr.doc.forEach((node) => blocks.push(node.textContent));
  return { blocks, selected: tr.doc.textBetween(tr.selection.from, tr.selection.to) };
}

describe('splitting line breaks before a block style', () => {
  const lines = [text('Title'), br, br, text('Middle line'), br, text('Last')];

  it('separates only the selected line', () => {
    expect(split('Title', lines)).toEqual({ blocks: ['Title', 'Middle lineLast'], selected: 'Title' });
    expect(split('Middle', lines)).toEqual({ blocks: ['Title', 'Middle line', 'Last'], selected: 'Middle' });
    expect(split('Last', lines)).toEqual({ blocks: ['TitleMiddle line', 'Last'], selected: 'Last' });
  });

  it('leaves a block without line breaks alone', () => {
    expect(split('Title', [text('Title only')]).blocks).toEqual(['Title only']);
  });
});
