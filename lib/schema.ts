import type { Query } from './db';

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id    text PRIMARY KEY,
  name  text NOT NULL,
  email text NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS documents (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id   text NOT NULL REFERENCES users(id),
  title      text NOT NULL,
  content    jsonb NOT NULL,
  version    integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS shares (
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id     text NOT NULL REFERENCES users(id),
  role        text NOT NULL CHECK (role IN ('viewer', 'editor')),
  PRIMARY KEY (document_id, user_id)
);
ALTER TABLE documents ADD COLUMN IF NOT EXISTS updated_by text;
CREATE TABLE IF NOT EXISTS versions (
  id          serial PRIMARY KEY,
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  title       text NOT NULL,
  content     jsonb NOT NULL,
  author_id   text NOT NULL REFERENCES users(id),
  saved_at    timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS comments (
  id          serial PRIMARY KEY,
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  author_id   text NOT NULL REFERENCES users(id),
  quote       text NOT NULL DEFAULT '',
  body        text NOT NULL,
  resolved    boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS presence (
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id     text NOT NULL REFERENCES users(id),
  editing     boolean NOT NULL DEFAULT false,
  seen_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (document_id, user_id)
);
`;

export const SEED_USERS = [
  { id: 'alice', name: 'Alice Chen', email: 'alice@example.com' },
  { id: 'bob', name: 'Bob Singh', email: 'bob@example.com' },
  { id: 'carol', name: 'Carol Diaz', email: 'carol@example.com' },
];

const SAMPLE_ID = '00000000-0000-4000-8000-000000000001';

const text = (value: string, ...marks: string[]) => ({
  type: 'text',
  text: value,
  ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}),
});
const block = (type: string, content: unknown[], attrs?: object) => ({ type, content, ...(attrs ? { attrs } : {}) });

const SAMPLE_CONTENT = block('doc', [
  block('heading', [text('Welcome to Ajaia Docs')], { level: 1 }),
  block('paragraph', [
    text('This sample is owned by '),
    text('Alice', 'bold'),
    text(' and shared with '),
    text('Bob', 'italic'),
    text(' as an editor. Carol has '),
    text('no access', 'underline'),
    text('.'),
  ]),
  block('heading', [text('Things to try')], { level: 2 }),
  block('bulletList', [
    block('listItem', [block('paragraph', [text('Format text with the toolbar or keyboard shortcuts')])]),
    block('listItem', [block('paragraph', [text('Share with Carol as a viewer, then switch user')])]),
    block('listItem', [block('paragraph', [text('Import a .txt, .md or .docx file from the dashboard')])]),
  ]),
]);

/** Inserts demo users and one shared document the first time the database is used. */
export async function seed(query: Query) {
  const existing = await query('SELECT 1 FROM users LIMIT 1');
  if (existing.length) return;
  for (const user of SEED_USERS) {
    await query('INSERT INTO users (id, name, email) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [
      user.id,
      user.name,
      user.email,
    ]);
  }
  await query(
    'INSERT INTO documents (id, owner_id, title, content) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING',
    [SAMPLE_ID, 'alice', 'Welcome to Ajaia Docs', JSON.stringify(SAMPLE_CONTENT)],
  );
  await query('INSERT INTO shares (document_id, user_id, role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [
    SAMPLE_ID,
    'bob',
    'editor',
  ]);
}
