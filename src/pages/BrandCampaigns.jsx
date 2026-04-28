import { useState, useEffect } from 'react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebase';
import {
  collection, query, where, getDocs, addDoc, serverTimestamp, orderBy, doc, updateDoc
} from 'firebase/firestore';
import {
  Briefcase, Users, Plus, X, Search, Edit
} from 'lucide-react';

const StatusBadge = ({ status }) => {
  const map = {
    active: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20',
    completed: 'bg-blue-500/10 text-blue-400 ring-blue-500/20',
    draft: 'bg-zinc-500/10 text-zinc-400 ring-zinc-500/20',
    accepted: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20',
    pending:  'bg-amber-500/10 text-amber-400 ring-amber-500/20',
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

const BrandCampaigns = () => {
  const { currentUser } = useAuth();

  const [campaigns, setCampaigns] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [profile, setProfile] = useState(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    campaignTitle: '', description: '', budget: '', platform: '', requirements: '', deadline: ''
  });

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editCampaignForm, setEditCampaignForm] = useState(null);

  const fetchData = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      // 1. Profile
      const { doc: firestoreDoc, getDoc } = await import('firebase/firestore');
      const snap = await getDoc(firestoreDoc(db, 'users', currentUser.uid));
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
          setCampaigns(cSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => (b.createdAt?.seconds||0) - (a.createdAt?.seconds||0)));
        }
      }

      // 3. Applications
      try {
        const aRef = collection(db, 'applications');
        const aQ = query(aRef, where('brandId', '==', currentUser.uid), orderBy('createdAt', 'desc'));
        const aSnap = await getDocs(aQ);
        setApplications(aSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (e) {
        if (e.code === 'failed-precondition') {
          const aRef = collection(db, 'applications');
          const aSnap = await getDocs(query(aRef, where('brandId', '==', currentUser.uid)));
          setApplications(aSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => (b.createdAt?.seconds||0) - (a.createdAt?.seconds||0)));
        }
      }
    } catch (err) {
      console.error('Error fetching brand campaigns:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [currentUser]);

  const handleUpdateApplicationStatus = async (app, newStatus) => {
    try {
      const appRef = doc(db, 'applications', app.id);
      await updateDoc(appRef, { status: newStatus });
      setApplications(prev => prev.map(a => a.id === app.id ? { ...a, status: newStatus } : a));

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

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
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

  const filtered = campaigns.filter(c =>
    c.campaignTitle?.toLowerCase().includes(search.toLowerCase()) ||
    c.platform?.toLowerCase().includes(search.toLowerCase())
  );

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
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Briefcase className="text-violet-500" size={28} />
            My Campaigns
          </h1>
          <p className="text-zinc-400 text-sm mt-1">Manage your campaigns and review applications</p>
        </div>
      </div>

      {/* ── Campaigns Section ── */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 border-b border-zinc-800">
          <h2 className="text-lg font-bold text-white">Active Campaigns</h2>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Search campaigns..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-48 pl-9 pr-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-sm font-bold shadow-lg shadow-violet-500/20 transition-all whitespace-nowrap"
            >
              <Plus size={16} /> New Campaign
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="w-16 h-16 bg-zinc-800 rounded-2xl flex items-center justify-center mb-4 text-zinc-600">
              <Briefcase size={28} />
            </div>
            <h3 className="text-white font-bold mb-1">
              {search ? 'No matching campaigns' : 'No campaigns created'}
            </h3>
            <p className="text-zinc-500 text-sm mb-6 max-w-sm">
              {search ? 'Try a different search term.' : 'Create your first campaign to start collaborating with creators.'}
            </p>
            {!search && (
              <button
                onClick={() => setIsCreateOpen(true)}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Create Campaign
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-zinc-500 font-semibold border-b border-zinc-800 bg-zinc-900/50">
                <tr>
                  <th className="px-6 py-3">Campaign Name</th>
                  <th className="px-6 py-3">Platform</th>
                  <th className="px-6 py-3">Deadline</th>
                  <th className="px-6 py-3 text-right">Budget</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Created</th>
                  <th className="px-6 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {filtered.map(camp => {
                  const date = camp.createdAt?.toDate
                    ? camp.createdAt.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                    : '—';
                  const deadlineStr = camp.deadline ? new Date(camp.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No deadline';
                  return (
                    <tr key={camp.id} className="hover:bg-zinc-800/50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-zinc-200">{camp.campaignTitle}</p>
                        {camp.description && (
                          <p className="text-xs text-zinc-500 mt-0.5 truncate max-w-xs">{camp.description}</p>
                        )}
                      </td>
                      <td className="px-6 py-4 text-zinc-400">{camp.platform || '—'}</td>
                      <td className="px-6 py-4 text-zinc-400 text-sm">{deadlineStr}</td>
                      <td className="px-6 py-4 text-right font-semibold text-emerald-400">
                        {camp.budget ? `₹${Number(String(camp.budget).replace(/[^0-9.]/g, '')).toLocaleString()}` : '—'}
                      </td>
                      <td className="px-6 py-4"><StatusBadge status={camp.status} /></td>
                      <td className="px-6 py-4 text-zinc-500 text-xs">{date}</td>
                      <td className="px-6 py-4 text-center">
                        <button onClick={() => openEditModal(camp)} className="text-zinc-600 hover:text-violet-400 transition-colors" title="Edit Campaign">
                          <Edit size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Applications Section ── */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden mt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 border-b border-zinc-800">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Users size={20} className="text-amber-500" />
            Received Applications
          </h2>
        </div>
        
        {applications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="w-16 h-16 bg-zinc-800 rounded-2xl flex items-center justify-center mb-4 text-zinc-600">
              <Users size={28} />
            </div>
            <h3 className="text-white font-bold mb-1">No applications received</h3>
            <p className="text-zinc-500 text-sm mb-6 max-w-sm">
              You haven't received any creator applications yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-zinc-500 font-semibold border-b border-zinc-800 bg-zinc-900/50">
                <tr>
                  <th className="px-6 py-3">Campaign</th>
                  <th className="px-6 py-3">Creator User ID</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {applications.map(app => (
                  <tr key={app.id} className="hover:bg-zinc-800/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-zinc-200">{app.campaignTitle || "Unknown Campaign"}</p>
                    </td>
                    <td className="px-6 py-4 text-zinc-400">{app.userId || "Unknown Creator"}</td>
                    <td className="px-6 py-4"><StatusBadge status={app.status} /></td>
                    <td className="px-6 py-4 text-right">
                      {app.status === 'pending' ? (
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => handleUpdateApplicationStatus(app, 'accepted')}
                            className="px-3 py-1.5 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 rounded-lg text-xs font-bold transition-colors"
                          >
                            Accept
                          </button>
                          <button 
                            onClick={() => handleUpdateApplicationStatus(app, 'rejected')}
                            className="px-3 py-1.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg text-xs font-bold transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-zinc-500 text-xs italic">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto hide-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-bold text-white">Create Campaign</h2>
                <p className="text-xs text-zinc-500 mt-1">Campaign will be set as Active immediately</p>
              </div>
              <button onClick={() => setIsCreateOpen(false)} className="text-zinc-500 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit}>
              <ModalInput label="Campaign Title" value={campaignForm.campaignTitle} onChange={e => setCampaignForm({ ...campaignForm, campaignTitle: e.target.value })} required placeholder="e.g. Summer Collection Launch" />
              <ModalInput label="Description" type="textarea" value={campaignForm.description} onChange={e => setCampaignForm({ ...campaignForm, description: e.target.value })} placeholder="What is this campaign about?" />
              <div className="grid grid-cols-2 gap-4">
                <ModalInput label="Budget (INR)" type="number" value={campaignForm.budget} onChange={e => setCampaignForm({ ...campaignForm, budget: e.target.value })} required placeholder="e.g. 50000" min="0" />
                <ModalInput label="Platform" value={campaignForm.platform} onChange={e => setCampaignForm({ ...campaignForm, platform: e.target.value })} placeholder="e.g. Instagram, YouTube" />
              </div>
              <div className="grid grid-cols-1 gap-4">
                <ModalInput label="Deadline" type="date" value={campaignForm.deadline} onChange={e => setCampaignForm({ ...campaignForm, deadline: e.target.value })} />
              </div>
              <ModalInput label="Requirements (Optional)" type="textarea" value={campaignForm.requirements} onChange={e => setCampaignForm({ ...campaignForm, requirements: e.target.value })} placeholder="e.g. Min 50K followers, Fitness niche..." />

              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => setIsCreateOpen(false)} className="flex-1 py-3 bg-zinc-900 border border-zinc-800 text-white rounded-xl font-semibold hover:bg-zinc-800 transition-colors">Cancel</button>
                <button type="submit" disabled={createLoading} className="flex-1 py-3 bg-violet-600 text-white rounded-xl font-bold shadow-lg shadow-violet-500/20 hover:bg-violet-500 disabled:opacity-50 transition-all">
                  {createLoading ? 'Creating...' : 'Create Campaign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditOpen && editCampaignForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto hide-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Edit Campaign</h2>
              <button onClick={() => setIsEditOpen(false)} className="text-zinc-500 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <ModalInput label="Campaign Title" value={editCampaignForm.campaignTitle} onChange={e => setEditCampaignForm({ ...editCampaignForm, campaignTitle: e.target.value })} required placeholder="e.g. Summer Collection Launch" />
              <ModalInput label="Description" type="textarea" value={editCampaignForm.description} onChange={e => setEditCampaignForm({ ...editCampaignForm, description: e.target.value })} placeholder="What is this campaign about?" />
              <div className="grid grid-cols-2 gap-4">
                <ModalInput label="Budget (INR)" type="number" value={editCampaignForm.budget} onChange={e => setEditCampaignForm({ ...editCampaignForm, budget: e.target.value })} required placeholder="e.g. 50000" min="0" />
                <ModalInput label="Platform" value={editCampaignForm.platform} onChange={e => setEditCampaignForm({ ...editCampaignForm, platform: e.target.value })} placeholder="e.g. Instagram, YouTube" />
              </div>
              <div className="grid grid-cols-1 gap-4">
                <ModalInput label="Deadline" type="date" value={editCampaignForm.deadline} onChange={e => setEditCampaignForm({ ...editCampaignForm, deadline: e.target.value })} />
              </div>
              <ModalInput label="Requirements (Optional)" type="textarea" value={editCampaignForm.requirements} onChange={e => setEditCampaignForm({ ...editCampaignForm, requirements: e.target.value })} placeholder="e.g. Min 50K followers, Fitness niche..." />

              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => setIsEditOpen(false)} className="flex-1 py-3 bg-zinc-900 border border-zinc-800 text-white rounded-xl font-semibold hover:bg-zinc-800 transition-colors">Cancel</button>
                <button type="submit" disabled={editLoading} className="flex-1 py-3 bg-violet-600 text-white rounded-xl font-bold shadow-lg shadow-violet-500/20 hover:bg-violet-500 disabled:opacity-50 transition-all">
                  {editLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </DashboardLayout>
  );
};

export default BrandCampaigns;
