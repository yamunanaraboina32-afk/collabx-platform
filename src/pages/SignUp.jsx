import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase/firebase';

/* ─── Shared input style ─────────────────────────────────────── */
const inputClass =
  'w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all duration-200';

const labelClass = 'block text-sm font-medium text-white/60 mb-1.5';

/* ─── Inline error / loading helpers ────────────────────────── */
const ErrorBanner = ({ message }) =>
  message ? (
    <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
      {message}
    </div>
  ) : null;

/* ─── Role selection cards ───────────────────────────────────── */
const ROLES = [
  {
    id: 'creator',
    emoji: '🎨',
    title: 'Creator',
    description: 'Influencers, content creators & freelancers looking to partner with brands.',
    gradient: 'from-violet-600/30 to-fuchsia-600/20',
    border: 'border-violet-500/40',
    hoverBorder: 'hover:border-violet-400',
    badge: 'bg-violet-500/20 text-violet-300',
  },
  {
    id: 'brand',
    emoji: '🏢',
    title: 'Brand',
    description: 'Businesses & marketers ready to launch creator-powered campaigns.',
    gradient: 'from-fuchsia-600/30 to-pink-600/20',
    border: 'border-fuchsia-500/40',
    hoverBorder: 'hover:border-fuchsia-400',
    badge: 'bg-fuchsia-500/20 text-fuchsia-300',
  },
];

/* ─── Creator form ───────────────────────────────────────────── */
const CreatorForm = ({ onBack }) => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    channelName: '',
    email: '',
    password: '',
    age: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 1. Create Firebase Auth account
      const { user } = await createUserWithEmailAndPassword(auth, form.email, form.password);

      // 2. Write user profile to Firestore
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        role: 'creator',
        name: form.fullName,
        email: form.email,
        channelName: form.channelName,
        age: Number(form.age),
        createdAt: serverTimestamp(),
      });

      // 3. Redirect to the creator dashboard immediately
      navigate('/creator-dashboard');
    } catch (err) {
      setError(friendlyError(err.code));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center gap-3 mb-2">
        <span className="text-2xl">🎨</span>
        <div>
          <h2 className="text-xl font-bold text-white">Creator Registration</h2>
          <p className="text-sm text-white/40">Fill in your details to get started</p>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div>
        <label className={labelClass}>Full Name</label>
        <input type="text" placeholder="e.g. Alex Johnson" value={form.fullName}
          onChange={set('fullName')} required className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Channel / Page Name</label>
        <input type="text" placeholder="e.g. @alexcreates" value={form.channelName}
          onChange={set('channelName')} required className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Email Address</label>
        <input type="email" placeholder="you@example.com" value={form.email}
          onChange={set('email')} required className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Password</label>
        <input type="password" placeholder="Min. 6 characters" value={form.password}
          onChange={set('password')} required minLength={6} className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Age</label>
        <input type="number" placeholder="e.g. 24" min="16" max="100" value={form.age}
          onChange={set('age')} required className={inputClass} />
      </div>

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onBack} disabled={loading}
          className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 text-sm font-semibold hover:bg-white/5 hover:text-white transition-all duration-200 disabled:opacity-40">
          ← Back
        </button>
        <button type="submit" disabled={loading}
          className="flex-1 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold shadow-lg shadow-violet-700/30 transition-all duration-200 hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100">
          {loading ? 'Creating account…' : 'Create Creator Account'}
        </button>
      </div>
    </form>
  );
};

/* ─── Brand form ─────────────────────────────────────────────── */
const BrandForm = ({ onBack }) => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    companyName: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 1. Create Firebase Auth account
      const { user } = await createUserWithEmailAndPassword(auth, form.email, form.password);

      // 2. Write user profile to Firestore
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        role: 'brand',
        name: form.name,
        email: form.email,
        companyName: form.companyName,
        createdAt: serverTimestamp(),
      });

      // 3. Redirect to the brand dashboard immediately
      navigate('/brand-dashboard');
    } catch (err) {
      setError(friendlyError(err.code));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center gap-3 mb-2">
        <span className="text-2xl">🏢</span>
        <div>
          <h2 className="text-xl font-bold text-white">Brand Registration</h2>
          <p className="text-sm text-white/40">Tell us about your business</p>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div>
        <label className={labelClass}>Your Name</label>
        <input type="text" placeholder="e.g. Sarah Mitchell" value={form.name}
          onChange={set('name')} required className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Work Email</label>
        <input type="email" placeholder="you@company.com" value={form.email}
          onChange={set('email')} required className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Password</label>
        <input type="password" placeholder="Min. 6 characters" value={form.password}
          onChange={set('password')} required minLength={6} className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Company / Brand Name</label>
        <input type="text" placeholder="e.g. Acme Corp" value={form.companyName}
          onChange={set('companyName')} required className={inputClass} />
      </div>

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onBack} disabled={loading}
          className="flex-1 py-3 rounded-xl border border-white/10 text-white/60 text-sm font-semibold hover:bg-white/5 hover:text-white transition-all duration-200 disabled:opacity-40">
          ← Back
        </button>
        <button type="submit" disabled={loading}
          className="flex-1 py-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-sm font-bold shadow-lg shadow-fuchsia-700/30 transition-all duration-200 hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100">
          {loading ? 'Creating account…' : 'Create Brand Account'}
        </button>
      </div>
    </form>
  );
};

/* ─── Role selection screen ──────────────────────────────────── */
const RoleSelect = ({ onSelect }) => (
  <div className="space-y-8">
    <div className="text-center">
      <h1 className="text-3xl font-extrabold text-white tracking-tight">Join CollabX</h1>
      <p className="mt-2 text-white/50 text-sm">Choose how you want to use the platform</p>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      {ROLES.map((role) => (
        <button
          key={role.id}
          onClick={() => onSelect(role.id)}
          className={`
            group text-left p-6 rounded-2xl border bg-gradient-to-br ${role.gradient}
            ${role.border} ${role.hoverBorder}
            hover:scale-[1.03] hover:shadow-2xl
            transition-all duration-300 cursor-pointer
          `}
        >
          <span className="text-4xl mb-4 block">{role.emoji}</span>
          <div className="flex items-center gap-2 mb-3">
            <h3 className="text-lg font-bold text-white">{role.title}</h3>
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${role.badge}`}>
              Free
            </span>
          </div>
          <p className="text-sm text-white/50 leading-relaxed">{role.description}</p>
          <div className="mt-5 flex items-center text-sm font-semibold text-white/70 group-hover:text-white transition-colors duration-200">
            Get started →
          </div>
        </button>
      ))}
    </div>
  </div>
);

/* ─── Human-readable Firebase error messages ─────────────────── */
const friendlyError = (code) => {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in.';
    case 'auth/invalid-email':
      return "That email address doesn't look right. Please check it.";
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
};

/* ─── Main SignUp page ───────────────────────────────────────── */
const SignUp = () => {
  const [role, setRole] = useState(null);

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center px-4 py-16">

      {/* Ambient glow blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-violet-700/20 blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-fuchsia-700/20 blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-xl">

        {/* Logo */}
        <Link to="/" className="flex justify-center mb-8">
          <span className="text-2xl font-extrabold tracking-tight text-white">
            Collab<span className="text-violet-400">X</span>
          </span>
        </Link>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
          {role === null && <RoleSelect onSelect={setRole} />}
          {role === 'creator' && <CreatorForm onBack={() => setRole(null)} />}
          {role === 'brand' && <BrandForm onBack={() => setRole(null)} />}

          <p className="mt-7 text-center text-sm text-white/30">
            Already have an account?{' '}
            <Link to="/login" className="text-violet-400 hover:text-violet-300 font-semibold transition-colors duration-200">
              Sign in
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
};

export default SignUp;
