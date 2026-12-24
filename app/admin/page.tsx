import type { Metadata } from 'next';
import AdminDashboard from '@/components/AdminDashboard';

export const metadata: Metadata = {
  title: 'Área da equipe | Meqe Cine',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <main className="wrap section">
      <AdminDashboard />
    </main>
  );
}
