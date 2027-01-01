import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DocumentEditor } from '@/components/DocumentEditor';
import { Header } from '@/components/Header';
import { getDocument } from '@/lib/documents';
import { AppError } from '@/lib/errors';
import type { Params } from '@/lib/http';
import { currentUser } from '@/lib/session';

export default async function DocumentPage({ params }: Params) {
  const user = await currentUser();
  if (!user) redirect('/');
  const { id } = await params;
  const document = await getDocument(user.id, id).catch((error) => {
    if (error instanceof AppError) return null;
    throw error;
  });
  return (
    <>
      <Header user={user} />
      {document ? (
        <DocumentEditor key={`${user.id}:${document.id}`} document={document} userId={user.id} />
      ) : (
        <main className="message">
          <h1>Document not found</h1>
          <p>It does not exist, or {user.name} does not have access.</p>
          <Link href="/" className="button">Back to documents</Link>
        </main>
      )}
    </>
  );
}
