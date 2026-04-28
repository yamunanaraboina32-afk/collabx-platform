import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { auth, db } from '../../firebase/firebase';
import { signOut } from 'firebase/auth';
import { collection, query, where, getDocs, updateDoc, doc, orderBy } from 'firebase/firestore';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Settings,
  Bell,
  Search,
  Menu,
  X,
  LogOut,
  Bookmark
} from 'lucide-react';

const DashboardLayout = ({ children }) => {
  const { userRole, currentUser } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  useEffect(() => {
    const fetchNotifications = async () => {
      if (!currentUser) return;
      try {
        const q = query(
          collection(db, 'notifications'),
          where('userId', '==', currentUser.uid),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        if (err.code === 'failed-precondition') {
          const snap = await getDocs(query(collection(db, 'notifications'), where('userId', '==', currentUser.uid)));
          setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => {
            const timeA = a.createdAt?.seconds || 0;
            const timeB = b.createdAt?.seconds || 0;
            return timeB - timeA;
          }));
        }
      }
    };
    fetchNotifications();
  }, [currentUser]);

  const handleOpenNotifications = async () => {
    setIsNotificationsOpen(!isNotificationsOpen);
    if (!isNotificationsOpen) {
      const unread = notifications.filter(n => !n.read);
      if (unread.length > 0) {
        try {
          await Promise.all(unread.map(n => updateDoc(doc(db, 'notifications', n.id), { read: true })));
          setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        } catch (err) {
          console.error("Error marking read:", err);
        }
      }
    }
  };

  // Define navigation based on role
  const navItems = userRole === 'brand' 
    ? [
        { name: 'Dashboard', path: '/brand-dashboard', icon: LayoutDashboard },
        { name: 'Campaigns', path: '/brand-campaigns', icon: Briefcase },
        { name: 'Creators', path: '/brand-creators', icon: Users },
        { name: 'Shortlist', path: '/brand-shortlist', icon: Bookmark },
        { name: 'Settings', path: '/brand-settings', icon: Settings },
      ]
    : [
        { name: 'Dashboard', path: '/creator-dashboard', icon: LayoutDashboard },
        { name: 'Portfolio', path: '/creator-portfolio', icon: Briefcase },
        { name: 'Applications', path: '/creator-applications', icon: Bookmark },
        { name: 'Collabs', path: '/creator-collabs', icon: Users },
        { name: 'Settings', path: '/creator-settings', icon: Settings },
      ];

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error signing out', error);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex overflow-hidden">
      
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-zinc-900 border-r border-zinc-800 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } flex flex-col`}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-zinc-800">
          <Link to="/" className="text-2xl font-extrabold tracking-tight text-white">
            Collab<span className="text-violet-500">X</span>
          </Link>
          <button 
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-zinc-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-violet-600/10 text-violet-400' 
                    : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-100'
                }`}
              >
                <Icon size={18} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-800">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-zinc-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* Top Navbar */}
        <header className="h-16 bg-zinc-900/50 backdrop-blur-sm border-b border-zinc-800 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-zinc-400 hover:text-white"
            >
              <Menu size={20} />
            </button>
            
            {/* Search */}
            <div className="hidden sm:flex relative group">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-violet-400 transition-colors" />
              <input
                type="text"
                placeholder="Search..."
                className="w-64 bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/50 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative">
              <button 
                onClick={handleOpenNotifications}
                className="relative p-2 text-zinc-400 hover:text-white transition-colors focus:outline-none"
              >
                <Bell size={20} />
                {notifications.some(n => !n.read) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-zinc-900" />
                )}
              </button>

              {/* Notifications Dropdown */}
              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl z-50 overflow-hidden">
                  <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                    <h3 className="text-sm font-bold text-white">Notifications</h3>
                  </div>
                  <div className="max-h-80 overflow-y-auto hide-scrollbar">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-zinc-500 text-sm">
                        No notifications
                      </div>
                    ) : (
                      <div className="divide-y divide-zinc-800/50">
                        {notifications.map(n => (
                          <div key={n.id} className="p-4 hover:bg-zinc-800/50 transition-colors">
                            <p className="text-sm text-zinc-300 leading-snug">{n.message || 'Notification'}</p>
                            <p className="text-xs text-zinc-500 mt-1.5">
                              {n.createdAt?.toDate ? n.createdAt.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric' }) : 'Just now'}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center text-sm font-bold shadow-lg cursor-pointer ring-2 ring-zinc-800 hover:ring-violet-500 transition-all">
              {userRole === 'brand' ? 'B' : 'C'}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto space-y-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
