import { Link } from 'react-router-dom';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-gray-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">

          {/* Brand */}
          <div>
            <Link to="/" className="text-2xl font-extrabold tracking-tight text-white">
              Collab<span className="text-violet-400">X</span>
            </Link>
            <p className="mt-2 text-sm text-gray-500 max-w-xs leading-relaxed">
              The premier marketplace connecting brands and creators for impactful, scalable collaborations.
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <Link to="/" className="hover:text-white transition-colors duration-200">Home</Link>
            <Link to="/login" className="hover:text-white transition-colors duration-200">Login</Link>
            <Link to="/signup" className="hover:text-white transition-colors duration-200">Sign Up</Link>
            <Link to="/" className="hover:text-white transition-colors duration-200">Privacy Policy</Link>
            <Link to="/" className="hover:text-white transition-colors duration-200">Terms of Service</Link>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-gray-800 text-center text-xs text-gray-600">
          © {year} CollabX. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
