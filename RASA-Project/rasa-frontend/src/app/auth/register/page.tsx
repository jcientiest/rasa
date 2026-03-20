'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '', country: '' });
  const { register, isLoading } = useAuthStore();
  const router = useRouter();

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters.'); return; }
    try {
      await register(form);
      toast.success('Welcome to RASA!');
      router.push('/');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Registration failed.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-16">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <Link href="/" className="font-serif text-4xl font-bold text-saffron tracking-widest">RASA</Link>
          <p className="text-smoke text-xs tracking-widest uppercase mt-2">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { label: 'Full Name', key: 'name', type: 'text', placeholder: 'Your name' },
            { label: 'Username', key: 'username', type: 'text', placeholder: 'ra_rasa' },
            { label: 'Email', key: 'email', type: 'email', placeholder: 'ra@rasa.com' },
            { label: 'Password', key: 'password', type: 'password', placeholder: '6+ characters' },
            { label: 'Country', key: 'country', type: 'text', placeholder: 'India' },
          ].map(f => (
            <div key={f.key}>
              <label className="input-label">{f.label}</label>
              <input
                type={f.type} required={f.key !== 'country'}
                value={(form as any)[f.key]}
                onChange={set(f.key)}
                placeholder={f.placeholder}
                className="input-base"
              />
            </div>
          ))}

          <button type="submit" disabled={isLoading} className="btn-primary w-full flex justify-center disabled:opacity-50">
            {isLoading ? 'Creating account...' : 'Create Account →'}
          </button>
        </form>

        <div className="divider my-8" />
        <p className="text-center text-xs text-smoke">
          Already have an account?{' '}
          <Link href="/auth/login" className="text-saffron hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}
