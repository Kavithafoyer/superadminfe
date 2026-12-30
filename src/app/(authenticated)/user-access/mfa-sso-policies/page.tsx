// import { MfaSsoPoliciesScreen } from '@/components/user-access';
import { redirect } from 'next/navigation';

export default function MfaSsoPoliciesPage() {
  // return <MfaSsoPoliciesScreen />;
  redirect('/user-access/internal-users');
}
