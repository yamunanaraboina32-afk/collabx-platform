import { useState, useEffect } from 'react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { Users, Bookmark } from 'lucide-react';

const StatusBadge = ({ status }) => {
  const map = {
    accepted: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20',
    pending:  'bg-amber-500/10 text-amber-400 ring-amber-500/20',
    rejected: 'bg-red-500/10 text-red-400 ring-red-500/20',
  };
  const cls = map[status] || 'bg-zinc-500/10 text-zinc-400 ring-zinc-500/20';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ring-1 ${cls}`}>
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'}
    </span>
  );
};

const CreatorApplications = () => {
  const { currentUser } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchApplications = async () => {
      if (!currentUser) return;
      setLoading(true);
      try {
        const appsRef = collection(db, 'applications');
        const q = query(appsRef, where('userId', '==', currentUser.uid), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        setApplications(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        if (err.code === 'failed-precondition') {
          // Fallback if index is not created
          const appsRef = collection(db, 'applications');
          const snap = await getDocs(query(appsRef, where('userId', '==', currentUser.uid)));
          setApplications(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        } else {
          console.error('Error fetching creator applications:', err);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchApplications();
  }, [currentUser]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 border-b border-zinc-800">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Bookmark className="text-violet-500" size={24} />
            My Applications
          </h2>
        </div>

        {applications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="w-16 h-16 bg-zinc-800 rounded-2xl flex items-center justify-center mb-4 text-zinc-600">
              <Users size={28} />
            </div>
            <h3 className="text-white font-bold mb-1">No applications yet</h3>
            <p className="text-zinc-500 text-sm mb-6 max-w-sm">
              You haven't applied to any campaigns yet. Browse campaigns in your dashboard to get started!
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-zinc-500 font-semibold border-b border-zinc-800 bg-zinc-900/50">
                <tr>
                  <th className="px-6 py-4">Campaign</th>
                  <th className="px-6 py-4">Brand</th>
                  <th className="px-6 py-4">Applied On</th>
                  <th className="px-6 py-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {applications.map(app => {
                  const date = app.createdAt?.toDate
                    ? app.createdAt.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                    : '—';
                  
                  return (
                    <tr key={app.id} className="hover:bg-zinc-800/50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-zinc-200">{app.campaignTitle || "No Title"}</p>
                      </td>
                      <td className="px-6 py-4 text-zinc-400">{app.brandName || "Unknown Brand"}</td>
                      <td className="px-6 py-4 text-zinc-500 text-sm">{date}</td>
                      <td className="px-6 py-4 text-right"><StatusBadge status={app.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default CreatorApplications;
