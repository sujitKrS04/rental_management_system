import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In — RMS',
  description: 'Rental Management System — sign in to your account',
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
