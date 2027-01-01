import { Dashboard } from '@/components/Dashboard';
import { Header } from '@/components/Header';
import { UserPicker } from '@/components/UserPicker';
import { listDocuments, listUsers } from '@/lib/documents';
import { currentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const user = await currentUser();
  if (!user) return <UserPicker users={await listUsers()} />;
  return (
    <>
      <Header user={user} />
      <Dashboard documents={await listDocuments(user.id)} name={user.name} />
    </>
  );
}
