import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/Dialog';
import { ArrowRight, ShieldAlert, Sparkles, CheckCircle2 } from 'lucide-react';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, loginAsGuest, isLoading, error: authError, clearError } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Guest modal state
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  const [guestName, setGuestName] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    setLocalError('');

    if (!name.trim() || !email.trim() || !password) {
      setLocalError('Please complete all required fields.');
      return;
    }

    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    const result = await register(name, email, password);
    setIsSubmitting(false);

    if (result.success) {
      navigate('/dashboard', { replace: true });
    }
  };

  const handleGuestLogin = async () => {
    const result = await loginAsGuest(guestName);
    setGuestModalOpen(false);
    if (result.success) {
      navigate('/dashboard', { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative selection:bg-zinc-800">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.1),rgba(255,255,255,0))] pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 transition-colors mb-6 group"
          >
            <div className="w-5 h-5 rounded bg-zinc-50 flex items-center justify-center text-zinc-950 font-mono text-xs font-bold">
              S
            </div>
            <span className="font-mono text-xs tracking-wider text-zinc-300 uppercase">Synthex IDE</span>
          </Link>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
            Create an account
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Start collaborating with peer-to-peer real-time editor and voice chat.
          </p>
        </div>

        {/* Card */}
        <div className="mt-8 bg-zinc-900/40 border border-zinc-800 rounded-xl p-6 sm:p-8 backdrop-blur-md shadow-2xl">
          {(localError || authError) && (
            <div className="mb-5 flex items-start gap-3 rounded-md border border-red-900/50 bg-red-950/40 p-3 text-sm text-red-300">
              <ShieldAlert className="h-5 w-5 shrink-0 text-red-400 mt-0.5" />
              <div className="font-mono text-xs leading-relaxed">{localError || authError}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Full Name
              </label>
              <Input
                type="text"
                placeholder="Ada Lovelace"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Email Address
              </label>
              <Input
                type="email"
                placeholder="ada@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Password
              </label>
              <Input
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Confirm Password
              </label>
              <Input
                type="password"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <Button
              type="submit"
              className="w-full mt-2 font-medium"
              isLoading={isSubmitting || isLoading}
            >
              Create Account
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-zinc-900/40 px-2 text-zinc-500 font-mono">Or instant access</span>
            </div>
          </div>

          {/* Guest Action */}
          <Button
            type="button"
            variant="outline"
            className="w-full border-zinc-800 hover:border-zinc-700 bg-zinc-950/50 text-zinc-300 hover:text-zinc-50 flex items-center justify-center gap-2"
            onClick={() => setGuestModalOpen(true)}
          >
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span>Continue as Guest</span>
          </Button>

          {/* Footer Navigation */}
          <p className="mt-6 text-center text-xs text-zinc-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-zinc-200 hover:text-zinc-50 underline underline-offset-4 decoration-zinc-700 hover:decoration-zinc-400 transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>

      {/* Guest Entry Dialog */}
      <Dialog open={guestModalOpen} onOpenChange={setGuestModalOpen}>
        <DialogHeader>
          <div className="w-9 h-9 rounded-md bg-zinc-900 border border-zinc-800 flex items-center justify-center text-emerald-400 mb-2">
            <Sparkles className="h-5 w-5" />
          </div>
          <DialogTitle>Instant Guest Access</DialogTitle>
          <DialogDescription>
            Join real-time coding rooms immediately without creating an account or password. Perfect for quick reviews and collaborative pairing.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <label className="block text-xs font-medium text-zinc-300">
            Display Alias (Optional)
          </label>
          <Input
            placeholder="e.g. Alex (or leave blank for random)"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            maxLength={25}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleGuestLogin();
            }}
          />
          <p className="text-[11px] text-zinc-500 font-mono">
            We will automatically assign you a unique avatar and collaborative cursor color.
          </p>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setGuestModalOpen(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={handleGuestLogin}
            className="bg-zinc-50 text-zinc-950 hover:bg-zinc-200"
          >
            Start Coding Now
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
