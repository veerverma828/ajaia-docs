import StarterKit from '@tiptap/starter-kit';

// One list of extensions shared by the editor, the file importer and the server-side validator,
// so all three agree on what a valid document is.
export const extensions = [StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: false })];
