import { redirect } from 'next/navigation';

export default function UserAccessIndexPage() {
  redirect('/user-access/internal-users');
}
