import { useState, useEffect } from 'react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebase';
import {
  collection, query, where, getDocs, addDoc, serverTimestamp, orderBy, doc, updateDoc
} from 'firebase/firestore';
import {
  Briefcase, TrendingUp, DollarSign, Users,
  Plus, X, Search, MoreHorizontal, Layers, Edit
} from 'lucide-react';

/* ══════════════════════════════════════════════════════════════
   COMPONENTS
══════════════════════════════════════════════════════════════ */
const StatusBadge = ({ status }) => {
  const map = {
    active: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20',
    completed: 'bg-blue-500/10 text-blue-400 ring-blue-500/20',
    draft: 'bg-zinc-500/10 text-zinc-400 ring-zinc-500/20',
    accepted: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20',
    pending: 'bg-amber-500/10 text-amber-400 ring-amber-500/20',
    rejected: 'bg-red-500/10 text-red-400 ring-red-500/20',
  };
  const cls = map[status] || map.draft;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ring-1 ${cls}`}>
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'}
    </span>
  );
};

const ModalInput = ({ label, type = 'text', ...props }) => (
  <div className="mb-4">
    <label className="block text-sm font-medium text-zinc-400 mb-1.5">{label}</label>
    {type === 'textarea' ? (
      <textarea
        className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 placeholder-zinc-600 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors resize-none h-24"
        {...props}
      />
    ) : (
      <input
        type={type}
        className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 placeholder-zinc-600 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors"
        {...props}
      />
    )}
  </div>
);

/* ══════════════════════════════════════════════════════════════
   BRAND DASHBOARD
══════════════════════════════════════════════════════════════ */
const BrandDashboard = () => {
  const { currentUser } = useAuth();

  // ── State ──
  const [profile, setProfile] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    campaignTitle: '', description: '', budget: '', platform: '', requirements: '', deadline: ''
  });

  // Edit Modal
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editCampaignForm, setEditCampaignForm] = useState(null);

  // ── Fetch ──
  const fetchData = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      // 1. Brand profile
      const { doc, getDoc } = await import('firebase/firestore');
      const snap = await getDoc(doc(db, 'users', currentUser.uid));
      if (snap.exists()) setProfile(snap.data());

      // 2. Campaigns
      try {
        const cRef = collection(db, 'campaigns');
        const cQ = query(cRef, where('brandId', '==', currentUser.uid), orderBy('createdAt', 'desc'));
        const cSnap = await getDocs(cQ);
        setCampaigns(cSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (e) {
        if (e.code === 'failed-precondition') {
          const cRef = collection(db, 'campaigns');
          const cSnap = await getDocs(query(cRef, where('brandId', '==', currentUser.uid)));
          setCampaigns(cSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      }

      // 3. Applications received on brand's campaigns
      try {
        const aRef = collection(db, 'applications');
        const aQ = query(aRef, where('brandId', '==', currentUser.uid), orderBy('createdAt', 'desc'));
        const aSnap = await getDocs(aQ);
        setApplications(aSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (e) {
        if (e.code === 'failed-precondition') {
          const aRef = collection(db, 'applications');
          const aSnap = await getDocs(query(aRef, where('brandId', '==', currentUser.uid)));
          setApplications(aSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      }
      console.log("Fetched Applications:", applications); // debug log
    } catch (err) {
      console.error('Error fetching brand dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [currentUser]);

  // ── Update Application Status ──
  const handleUpdateApplicationStatus = async (app, newStatus) => {
    try {
      const appRef = doc(db, 'applications', app.id);
      await updateDoc(appRef, { status: newStatus });
      setApplications(prev => prev.map(a => a.id === app.id ? { ...a, status: newStatus } : a));

      // Create Notification
      const newNotification = {
        userId: app.userId,
        message: `Your application for ${app.campaignTitle || 'a campaign'} was ${newStatus}`,
        type: newStatus,
        read: false,
        createdAt: serverTimestamp(),
      };
      await addDoc(collection(db, 'notifications'), newNotification);

    } catch (err) {
      console.error('Error updating application status:', err);
    }
  };

  // ── Create Campaign ──
  const handleCreateSubmit = async (e) => {
    e.preventDefault();

    // Validations to ensure documents have all necessary fields
    if (!campaignForm.campaignTitle || !campaignForm.budget || !campaignForm.platform) {
      alert("Please fill in Campaign Title, Budget, and Platform.");
      return;
    }

    setCreateLoading(true);
    try {
      const newCampaign = {
        campaignTitle: campaignForm.campaignTitle || "No Title",
        description: campaignForm.description || "No description provided.",
        budget: campaignForm.budget || "N/A",
        platform: campaignForm.platform || "Any Platform",
        requirements: campaignForm.requirements || "",
        deadline: campaignForm.deadline || "",
        brandId: currentUser.uid || "",
        brandName: profile?.name || profile?.companyName || "Unknown Brand",
        status: 'active',
        createdAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, 'campaigns'), newCampaign);
      setCampaigns(prev => [{ id: docRef.id, ...newCampaign }, ...prev]);
      setCampaignForm({ campaignTitle: '', description: '', budget: '', platform: '', requirements: '', deadline: '' });
      setIsCreateOpen(false);
    } catch (err) {
      console.error('Error creating campaign:', err);
    } finally {
      setCreateLoading(false);
    }
  };

  // ── Edit Campaign ──
  const openEditModal = (camp) => {
    setEditCampaignForm({
      id: camp.id,
      campaignTitle: camp.campaignTitle || '',
      description: camp.description || '',
      budget: camp.budget || '',
      platform: camp.platform || '',
      requirements: camp.requirements || '',
      deadline: camp.deadline || ''
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editCampaignForm.campaignTitle || !editCampaignForm.budget || !editCampaignForm.platform) {
      alert("Please fill in Campaign Title, Budget, and Platform.");
      return;
    }

    setEditLoading(true);
    try {
      const campRef = doc(db, 'campaigns', editCampaignForm.id);
      const updateData = {
        campaignTitle: editCampaignForm.campaignTitle,
        description: editCampaignForm.description,
        budget: editCampaignForm.budget,
        platform: editCampaignForm.platform,
        requirements: editCampaignForm.requirements,
        deadline: editCampaignForm.deadline
      };
      await updateDoc(campRef, updateData);

      setCampaigns(prev => prev.map(c => c.id === editCampaignForm.id ? { ...c, ...updateData } : c));
      setIsEditOpen(false);
    } catch (err) {
      console.error('Error updating campaign:', err);
    } finally {
      setEditLoading(false);
    }
  };

  // ── Derived stats ──
  const totalCampaigns = campaigns.length;
  const activeCampaigns = campaigns.filter(c => c.status === 'active').length;
  const totalBudget = campaigns.reduce((sum, c) => {
    const n = parseFloat(String(c.budget).replace(/[^0-9.]/g, ''));
    return sum + (isNaN(n) ? 0 : n);
  }, 0);
  const totalApplications = applications.length;

  const STATS = [
    { label: 'Total Campaigns', value: String(totalCampaigns), icon: Layers, color: 'text-violet-400', bg: 'bg-violet-500/10' },
    { label: 'Active Campaigns', value: String(activeCampaigns), icon: Briefcase, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Total Budget', value: totalBudget > 0 ? `₹${totalBudget.toLocaleString()}` : '—', icon: DollarSign, color: 'text-fuchsia-400', bg: 'bg-fuchsia-500/10' },
    { label: 'Applications Received', value: String(totalApplications), icon: Users, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  ];

  // ── Filtered campaigns by search ──
  const filtered = campaigns.filter(c =>
    c.campaignTitle?.toLowerCase().includes(search.toLowerCase()) ||
    c.platform?.toLowerCase().includes(search.toLowerCase())
  );

  const avatarUrl = profile
    ? `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.companyName || profile.name || 'Brand')}&background=7c3aed&color=fff&size=250`
    : '';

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

      {/* ── Brand Profile Header ── */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 lg:p-8 flex flex-col md:flex-row gap-6 items-start relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-fuchsia-600/10 rounded-full blur-3xl pointer-events-none" />

        {profile && (
          <img src={avatarUrl} alt={profile.companyName || profile.name} className="w-20 h-20 rounded-2xl object-cover ring-4 ring-zinc-800 flex-shrink-0" />
        )}

        <div className="flex-1 z-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white">{profile?.companyName || profile?.name || 'Your Brand'}</h1>
              <p className="text-zinc-400 text-sm mt-0.5">{profile?.email || ''}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Stats Grid ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STATS.map((stat, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-zinc-500 text-xs font-medium mb-2">{stat.label}</p>
                <h3 className="text-2xl font-bold text-white">{stat.value}</h3>
              </div>
              <div className={`p-2.5 rounded-xl ${stat.bg} ${stat.color}`}>
                <stat.icon size={20} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Active Campaigns Overview ── */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white">Active Campaigns</h2>
          <button
            onClick={() => window.location.href = '/brand-campaigns'}
            className="text-violet-400 hover:text-violet-300 text-sm font-semibold transition-colors"
          >
            View All Campaigns &rarr;
          </button>
        </div>

        {(() => {
          const activeCampaigns = campaigns.filter(c => c.status === 'active').slice(0, 4);

          if (activeCampaigns.length === 0) {
            return (
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center">
                <Briefcase size={28} className="text-zinc-600 mb-3" />
                <h3 className="text-white font-bold mb-1">No active campaigns</h3>
                <p className="text-zinc-500 text-sm mb-4">Create a new campaign to start finding creators.</p>
                <button
                  onClick={() => window.location.href = '/brand-campaigns'}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  Manage Campaigns
                </button>
              </div>
            );
          }

          return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {activeCampaigns.map(camp => {
                const deadlineStr = camp.deadline ? new Date(camp.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No deadline';
                return (
                  <div key={camp.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 hover:border-violet-500/30 transition-colors flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-white text-base truncate mb-1" title={camp.campaignTitle}>
                        {camp.campaignTitle || 'Untitled'}
                      </h3>
                      <p className="text-xs text-zinc-500 mb-4 uppercase tracking-wider">{camp.platform || 'General'}</p>
                    </div>

                    <div className="space-y-2 mt-auto">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-zinc-400">Deadline</span>
                        <span className="text-zinc-200 font-medium">{deadlineStr}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-zinc-400">Budget</span>
                        <span className="text-emerald-400 font-bold">
                          {camp.budget ? `₹${Number(String(camp.budget).replace(/[^0-9.]/g, '')).toLocaleString()}` : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

    </DashboardLayout>
  );
};

export default BrandDashboard;
