import { useState, useEffect } from 'react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { Briefcase, Users } from 'lucide-react';

const StatusBadge = ({ status }) => {
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ring-1 bg-emerald-500/10 text-emerald-400 ring-emerald-500/20">
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'}
    </span>
  );
};

const CreatorCollabs = () => {
  const { currentUser } = useAuth();
  const [collabs, setCollabs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCollabs = async () => {
      if (!currentUser) return;
      setLoading(true);
      try {
        const appsRef = collection(db, 'applications');
        const q = query(
          appsRef, 
          where('userId', '==', currentUser.uid),
          where('status', '==', 'accepted'),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        setCollabs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        if (err.code === 'failed-precondition') {
          // Fallback if index is not created for multiple wheres or orderBy
          const appsRef = collection(db, 'applications');
          const snap = await getDocs(query(appsRef, where('userId', '==', currentUser.uid)));
          // Manually filter by accepted in memory as fallback
          const allApps = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          const acceptedApps = allApps.filter(app => app.status === 'accepted');
          setCollabs(acceptedApps);
        } else {
          console.error('Error fetching creator collabs:', err);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchCollabs();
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
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Users className="text-emerald-400" size={24} />
          My Collaborations
        </h2>
      </div>

      {collabs.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col items-center justify-center py-16 text-center px-4">
          <div className="w-16 h-16 bg-zinc-800 rounded-2xl flex items-center justify-center mb-4 text-zinc-600">
            <Briefcase size={28} />
          </div>
          <h3 className="text-white font-bold mb-1">No collaborations yet</h3>
          <p className="text-zinc-500 text-sm mb-6 max-w-sm">
            When brands accept your applications, your collaborations will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {collabs.map(collab => (
            <div key={collab.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col hover:border-emerald-500/50 transition-colors shadow-sm">
              <div className="flex-1">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-bold text-white line-clamp-2">{collab.campaignTitle || "No Title"}</h3>
                  <div className="ml-3">
                    <StatusBadge status={collab.status} />
                  </div>
                </div>
                
                <div className="mb-4">
                  <p className="text-sm text-violet-400 font-semibold">{collab.brandName || "Unknown Brand"}</p>
                </div>
                
                <div className="mb-2">
                  <span className="inline-flex items-center px-2.5 py-1 bg-zinc-800 text-zinc-300 text-xs font-semibold rounded-lg">
                    {collab.platform || "Any Platform"}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default CreatorCollabs;
