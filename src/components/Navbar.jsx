import { Link, useLocation } from 'react-router-dom';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Login', to: '/login' },
  { label: 'Sign Up', to: '/signup', cta: true },
];

const Navbar = () => {
  const { pathname } = useLocation();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 w-full">
      {/* Glassmorphism bar */}
      <div className="bg-black/40 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <Link to="/" className="text-2xl font-extrabold tracking-tight text-white">
              Collab<span className="text-violet-400">X</span>
            </Link>

            {/* Desktop links */}
            <div className="flex items-center gap-2">
              {NAV_LINKS.map(({ label, to, cta }) =>
                cta ? (
                  <Link
                    key={to}
                    to={to}
                    className="ml-2 px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors duration-200"
                  >
                    {label}
                  </Link>
                ) : (
                  <Link
                    key={to}
                    to={to}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                      pathname === to
                        ? 'text-white bg-white/10'
                        : 'text-white/70 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {label}
                  </Link>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
