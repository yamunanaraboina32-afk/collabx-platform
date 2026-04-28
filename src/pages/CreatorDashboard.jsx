import { useState, useEffect } from 'react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebase';
import { 
  doc, getDoc, updateDoc, collection, query, where, getDocs, addDoc, serverTimestamp, orderBy 
} from 'firebase/firestore';
import { 
  Eye, TrendingUp, Handshake, MapPin, Link as LinkIcon, 
  Edit3, ExternalLink, Heart, Plus, X, Users, Image as ImageIcon,
  Globe, Briefcase
} from 'lucide-react';


/* ══════════════════════════════════════════════════════════════
   COMPONENTS
══════════════════════════════════════════════════════════════ */

const StatusBadge = ({ status }) => {
  const map = {
    accepted: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20',
    pending:  'bg-amber-500/10 text-amber-400 ring-amber-500/20',
    rejected: 'bg-red-500/10 text-red-400 ring-red-500/20',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ring-1 ${map[status]}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

// Simple input styling wrapper for Modals
const ModalInput = ({ label, type = "text", ...props }) => (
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

const CreatorDashboard = () => {
  const { currentUser } = useAuth();
  
  // ── State ──
  const [profile, setProfile] = useState(null);
  const [portfolio, setPortfolio] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isAddWorkOpen, setIsAddWorkOpen] = useState(false);
  const [selectedPortfolioItem, setSelectedPortfolioItem] = useState(null);
  const [availableCampaigns, setAvailableCampaigns] = useState([]);
  const [applyingCampaignId, setApplyingCampaignId] = useState(null);

  // Forms
  const [profileForm, setProfileForm] = useState({});
  const [workForm, setWorkForm] = useState({
    title: '', description: '', imageUrl: '', platform: '', engagement: '', featured: false
  });
  const [formLoading, setFormLoading] = useState(false);

  // ── Apply to Campaign Handler ──
  const handleApplyToCampaign = async (campaign) => {
    if (applications.some(app => app.campaignId === campaign.id)) return;
    
    setApplyingCampaignId(campaign.id);
    try {
      const newApp = {
        userId: currentUser.uid,
        campaignId: campaign.id,
        campaignTitle: campaign.campaignTitle,
        brandId: campaign.brandId,
        brandName: campaign.brandName || '',
        status: 'pending',
        createdAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, 'applications'), newApp);
      // Instantly reflect in UI without re-fetching
      setApplications(prev => [{ id: docRef.id, ...newApp }, ...prev]);
    } catch (err) {
      console.error('Error applying to campaign:', err);
    } finally {
      setApplyingCampaignId(null);
    }
  };

  // ── Fetch Data ──
  const fetchData = async () => {
    if (!currentUser) return;
    setLoading(true);

    // 1. Fetch Profile
    try {
      const docRef = doc(db, 'users', currentUser.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setProfile(data);
        setProfileForm({
          name: data.name || '',
          bio: data.bio || '',
          niche: data.niche || '',
          followers: data.followers || '',
          views: data.views || '',
          location: data.location || '',
          socialLinks: data.socialLinks || { instagram: '', youtube: '', website: '' }
        });
      }
    } catch (e) {
      console.error("Error fetching profile:", e);
    }

    // 2. Fetch Portfolio
    try {
      const portRef = collection(db, 'portfolio');
      const q = query(portRef, where('userId', '==', currentUser.uid), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const portData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPortfolio(portData);
    } catch (error) {
      console.error("Error fetching portfolio:", error);
      if (error.code === 'failed-precondition') {
         console.warn("Index required. Fetching without orderBy for now.");
         const portRef = collection(db, 'portfolio');
         const q = query(portRef, where('userId', '==', currentUser.uid));
         const querySnapshot = await getDocs(q);
         const portData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
         setPortfolio(portData);
      }
    }

    // 3. Fetch Applications
    try {
      const appsRef = collection(db, 'applications');
      const appsQuery = query(
        appsRef,
        where('userId', '==', currentUser.uid),
        orderBy('createdAt', 'desc')
      );
      const appsSnap = await getDocs(appsQuery);
      setApplications(appsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (appsErr) {
      if (appsErr.code === 'failed-precondition') {
        // Index not yet created — fetch without ordering
        const appsRef = collection(db, 'applications');
        const appsSnap = await getDocs(
          query(appsRef, where('userId', '==', currentUser.uid))
        );
        setApplications(appsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      } else {
        console.error("Error fetching applications:", appsErr);
      }
    }

    // 4. Fetch All Available Campaigns
    try {
      const campRef = collection(db, 'campaigns');
      const campSnap = await getDocs(campRef); // Using ONLY getDocs(collection(db, "campaigns")) as requested
      const campaignsData = campSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      console.log("Fetched Campaigns raw:", campaignsData);
      
      if (campaignsData.length === 0) {
        console.warn("No campaigns found in Firestore. Check database connection or collection contents.");
      }
      setAvailableCampaigns(campaignsData);
    } catch (campErr) {
      console.error("Error fetching campaigns:", campErr);
    }
    
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [currentUser]);

  // ── Handlers ──
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      // Normalize social link URLs (ensure they have a protocol)
      const normalizeUrl = (url) => {
        if (!url || url.trim() === '') return '';
        return url.startsWith('http') ? url : `https://${url}`;
      };
      const sanitized = {
        ...profileForm,
        socialLinks: {
          instagram: normalizeUrl(profileForm.socialLinks?.instagram),
          youtube: normalizeUrl(profileForm.socialLinks?.youtube),
          website: normalizeUrl(profileForm.socialLinks?.website),
        }
      };
      await updateDoc(doc(db, 'users', currentUser.uid), sanitized);
      setProfile(prev => ({ ...prev, ...sanitized }));
      setIsEditProfileOpen(false);
    } catch (error) {
      console.error("Error updating profile:", error);
    } finally {
      setFormLoading(false);
    }
  };

  const handleAddWorkSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const newItem = {
        ...workForm,
        userId: currentUser.uid,
        createdAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, 'portfolio'), newItem);
      
      // Update local state to avoid refetching
      setPortfolio(prev => [{ id: docRef.id, ...newItem }, ...prev]);
      setIsAddWorkOpen(false);
      setWorkForm({ title: '', description: '', imageUrl: '', platform: '', engagement: '', featured: false });
    } catch (error) {
      console.error("Error adding portfolio item:", error);
    } finally {
      setFormLoading(false);
    }
  };

  if (loading || !profile) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  // Derived Stats from real data
  const featuredWork = portfolio.filter(item => item.featured).slice(0, 5);
  const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=6d28d9&color=fff&size=250`;
  
  const avgEngagement = portfolio.length > 0
    ? (() => {
        const nums = portfolio
          .map(p => parseFloat(p.engagement))
          .filter(n => !isNaN(n));
        return nums.length > 0 ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) + '%' : 'N/A';
      })()
    : 'N/A';

  const dynamicStats = [
    { label: 'Total Views', value: profile.views || '—', icon: Eye, color: 'text-violet-400', bg: 'bg-violet-500/10' },
    { label: 'Avg Engagement', value: avgEngagement, icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Portfolio Items', value: String(portfolio.length), icon: Handshake, color: 'text-fuchsia-400', bg: 'bg-fuchsia-500/10' },
  ];

  return (
    <DashboardLayout>
      
      {/* ── Profile Header ── */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 lg:p-8 flex flex-col md:flex-row gap-8 items-start relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />
        
        <img src={avatarUrl} alt={profile.name} className="w-32 h-32 rounded-2xl object-cover ring-4 ring-zinc-800" />
        
        <div className="flex-1 space-y-4 z-10 w-full">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-white">{profile.name}</h1>
              <p className="text-violet-400 font-medium">
                {profile.channelName ? `${profile.channelName} • ` : ''} 
                {profile.niche || 'Add your niche'}
              </p>
            </div>
            <button 
              onClick={() => setIsEditProfileOpen(true)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-sm font-medium transition-colors"
            >
              <Edit3 size={16} /> Edit Profile
            </button>
          </div>
          
          <p className="text-zinc-400 max-w-2xl leading-relaxed">
            {profile.bio || "Add a bio to tell brands about yourself..."}
          </p>

          <div className="flex flex-wrap items-center gap-6 text-sm text-zinc-500">
            <span className="flex items-center gap-1.5 text-zinc-300 font-semibold">
              <Users size={16} className="text-zinc-500" />
              {profile.followers || '0'} Followers
            </span>
            {profile.location && (
              <span className="flex items-center gap-1.5">
                <MapPin size={16} /> {profile.location}
              </span>
            )}
            {profile.socialLinks?.website && (
              <a href={profile.socialLinks.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-violet-400 transition-colors">
                <Globe size={16} /> {profile.socialLinks.website.replace(/^https?:\/\//, '')}
              </a>
            )}
            {profile.socialLinks?.instagram && (
              <a href={profile.socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-pink-400 transition-colors">
                <LinkIcon size={16} /> Instagram
              </a>
            )}
            {profile.socialLinks?.youtube && (
              <a href={profile.socialLinks.youtube} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-red-400 transition-colors">
                <LinkIcon size={16} /> YouTube
              </a>
            )}
          </div>
        </div>
      </div>

      {/* ── Stats Grid (Dynamic) ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {dynamicStats.map((stat, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-zinc-400 text-sm font-medium mb-1">{stat.label}</p>
                <h3 className="text-3xl font-bold text-white">{stat.value}</h3>
              </div>
              <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                <stat.icon size={24} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Featured Work (Horizontal Scroll) ── */}
      {featuredWork.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-white mb-4">Featured Work</h2>
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x hide-scrollbar">
            {featuredWork.map((work) => (
              <div key={work.id} className="min-w-[280px] sm:min-w-[320px] bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden snap-start group cursor-pointer hover:border-violet-500/50 transition-colors" onClick={() => setSelectedPortfolioItem(work)}>
                <div className="h-40 overflow-hidden relative bg-zinc-800">
                  {work.imageUrl ? (
                    <img src={work.imageUrl} alt={work.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-600"><ImageIcon size={40} /></div>
                  )}
                  <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md text-xs font-semibold text-white">
                    {work.platform || 'General'}
                  </div>
                </div>
                <div className="p-4 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white truncate pr-4">{work.title}</h3>
                  <ExternalLink size={16} className="text-zinc-500 group-hover:text-violet-400" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Lower Split: Applications & Portfolio ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Applications */}
        <div className="space-y-8">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Recent Applications</h2>
            </div>
            {applications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="w-12 h-12 bg-zinc-800 rounded-xl flex items-center justify-center mb-3 text-zinc-600">
                  <Handshake size={24} />
                </div>
                <p className="text-sm font-semibold text-zinc-400">No applications yet</p>
                <p className="text-xs text-zinc-600 mt-1">Your campaign applications will appear here.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {applications.map((app) => (
                  <div key={app.id} className="flex items-center justify-between p-3 rounded-xl bg-zinc-800/50 hover:bg-zinc-800 transition-colors">
                    <div>
                      <h4 className="text-sm font-bold text-white">{app.brandName}</h4>
                      <p className="text-xs text-zinc-400">{app.campaignTitle}</p>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Portfolio Grid */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
             <h2 className="text-lg font-bold text-white">Portfolio</h2>
             <button onClick={() => setIsAddWorkOpen(true)} className="flex items-center gap-1.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 px-3 py-1.5 rounded-lg transition-colors">
               <Plus size={16} /> Add Work
             </button>
          </div>
          
          {portfolio.length === 0 ? (
            <div className="border-2 border-dashed border-zinc-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center mb-4 text-zinc-600">
                <ImageIcon size={32} />
              </div>
              <h3 className="text-white font-bold mb-1">No portfolio items yet</h3>
              <p className="text-zinc-500 text-sm mb-6 max-w-sm">Showcase your best work to brands by adding posts, videos, or campaigns.</p>
              <button onClick={() => setIsAddWorkOpen(true)} className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-semibold rounded-lg transition-colors">
                Add Your First Item
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {portfolio.map((item) => (
                <div 
                  key={item.id} 
                  className="aspect-square bg-zinc-800 rounded-xl overflow-hidden relative group cursor-pointer border border-zinc-800"
                  onClick={() => setSelectedPortfolioItem(item)}
                >
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 flex items-center justify-center text-zinc-500"><ImageIcon size={32} /></div>
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white p-4 text-center">
                    <span className="font-bold text-lg mb-1">{item.engagement}</span>
                    <span className="text-xs uppercase tracking-wider text-violet-400 font-semibold">{item.platform}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* ── Browse Campaigns Section ── */}
      <div className="mt-8">
        <h2 className="text-lg font-bold text-white mb-4">Browse Campaigns</h2>
        {availableCampaigns.length === 0 ? (
          <div className="border-2 border-dashed border-zinc-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center mb-4 text-zinc-600">
              <Briefcase size={32} />
            </div>
            <h3 className="text-white font-bold mb-1">No campaigns available</h3>
            <p className="text-zinc-500 text-sm max-w-sm">Brands haven't posted any campaigns yet. Check back later!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableCampaigns.map((camp) => {
              const hasApplied = applications.some(app => app.campaignId === camp.id);
              const isApplying = applyingCampaignId === camp.id;
              
              const deadlineStr = camp.deadline 
                ? new Date(camp.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) 
                : 'No deadline';

              return (
                <div key={camp.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col hover:border-violet-500/50 transition-colors shadow-sm">
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-lg font-bold text-white line-clamp-2">{camp.campaignTitle || "No Title"}</h3>
                      <span className="text-emerald-400 font-bold text-sm whitespace-nowrap ml-3 bg-emerald-500/10 px-2.5 py-1 rounded-lg">
                        {camp.budget ? `₹${Number(String(camp.budget).replace(/[^0-9.]/g, '')).toLocaleString()}` : 'N/A'}
                      </span>
                    </div>
                    
                    <div className="mb-4">
                      <p className="text-sm text-violet-400 font-semibold">{camp.brandName || "Unknown Brand"}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">Deadline: {deadlineStr}</p>
                    </div>

                    <p className="text-sm text-zinc-400 line-clamp-3 mb-4">{camp.description || 'No description provided.'}</p>
                    
                    <div className="mb-6">
                      <span className="inline-flex items-center px-2.5 py-1 bg-zinc-800 text-zinc-300 text-xs font-semibold rounded-lg">
                        {camp.platform || "Any Platform"}
                      </span>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleApplyToCampaign(camp)}
                    disabled={hasApplied || isApplying}
                    className={`w-full py-2.5 rounded-xl font-bold text-sm transition-all ${
                      hasApplied 
                        ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                        : isApplying
                        ? 'bg-violet-600/50 text-white cursor-not-allowed'
                        : 'bg-violet-600 text-white hover:bg-violet-500 shadow-lg shadow-violet-500/20'
                    }`}
                  >
                    {hasApplied ? 'Already Applied' : isApplying ? 'Applying...' : 'Apply Now'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════
          MODALS
      ══════════════════════════════════════════════════════════════ */}

      {/* ── Portfolio Detail Modal ── */}
      {selectedPortfolioItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setSelectedPortfolioItem(null)}>
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-2xl w-full overflow-hidden flex flex-col md:flex-row relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setSelectedPortfolioItem(null)} className="absolute top-4 right-4 z-10 p-1.5 bg-black/50 text-white rounded-full hover:bg-black/70">
              <X size={16} />
            </button>
            <div className="w-full md:w-1/2 aspect-square md:aspect-auto bg-zinc-800 relative">
               {selectedPortfolioItem.imageUrl ? (
                 <img src={selectedPortfolioItem.imageUrl} alt="Preview" className="w-full h-full object-cover" />
               ) : (
                 <div className="w-full h-full bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 flex items-center justify-center text-zinc-500"><ImageIcon size={48} /></div>
               )}
            </div>
            <div className="p-6 md:p-8 flex flex-col justify-center w-full md:w-1/2">
              <span className="text-xs font-semibold text-violet-400 uppercase tracking-wider mb-2">{selectedPortfolioItem.platform}</span>
              <h3 className="text-2xl font-bold text-white mb-2">{selectedPortfolioItem.title}</h3>
              <p className="text-zinc-400 text-sm mb-6">{selectedPortfolioItem.description || 'No description provided.'}</p>
              
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 mb-2">
                 <p className="text-xs text-zinc-500 mb-1">Engagement / Metric</p>
                 <p className="text-xl font-bold text-emerald-400">{selectedPortfolioItem.engagement || 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Profile Modal ── */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl max-w-md w-full p-6 relative max-h-[90vh] overflow-y-auto hide-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Edit Profile</h2>
              <button onClick={() => setIsEditProfileOpen(false)} className="text-zinc-500 hover:text-white"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleProfileSubmit}>
              <ModalInput label="Full Name" value={profileForm.name} onChange={e => setProfileForm({...profileForm, name: e.target.value})} required />
              <ModalInput label="Niche (e.g. Tech, Fashion)" value={profileForm.niche} onChange={e => setProfileForm({...profileForm, niche: e.target.value})} />
              <ModalInput label="Bio" type="textarea" value={profileForm.bio} onChange={e => setProfileForm({...profileForm, bio: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <ModalInput label="Followers (e.g. 100K)" value={profileForm.followers} onChange={e => setProfileForm({...profileForm, followers: e.target.value})} />
                <ModalInput label="Total Views (e.g. 2.4M)" value={profileForm.views} onChange={e => setProfileForm({...profileForm, views: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <ModalInput label="Location" value={profileForm.location} onChange={e => setProfileForm({...profileForm, location: e.target.value})} />
              </div>
              <p className="text-sm font-semibold text-white mt-6 mb-3">Social Links</p>
              <div className="space-y-4">
                <ModalInput label="Instagram URL" value={profileForm.socialLinks?.instagram || ''} onChange={e => setProfileForm({...profileForm, socialLinks: {...profileForm.socialLinks, instagram: e.target.value}})} placeholder="https://instagram.com/..." />
                <ModalInput label="YouTube URL" value={profileForm.socialLinks?.youtube || ''} onChange={e => setProfileForm({...profileForm, socialLinks: {...profileForm.socialLinks, youtube: e.target.value}})} placeholder="https://youtube.com/..." />
                <ModalInput label="Website URL" value={profileForm.socialLinks?.website || ''} onChange={e => setProfileForm({...profileForm, socialLinks: {...profileForm.socialLinks, website: e.target.value}})} placeholder="https://" />
              </div>
              
              <div className="mt-8 flex gap-3">
                <button type="button" onClick={() => setIsEditProfileOpen(false)} className="flex-1 py-3 bg-zinc-900 border border-zinc-800 text-white rounded-xl font-semibold hover:bg-zinc-800 transition-colors">Cancel</button>
                <button type="submit" disabled={formLoading} className="flex-1 py-3 bg-violet-600 text-white rounded-xl font-bold shadow-lg shadow-violet-500/20 hover:bg-violet-500 disabled:opacity-50 transition-all">
                  {formLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Add Work Modal ── */}
      {isAddWorkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl max-w-md w-full p-6 relative max-h-[90vh] overflow-y-auto hide-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Add Portfolio Item</h2>
              <button onClick={() => setIsAddWorkOpen(false)} className="text-zinc-500 hover:text-white"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleAddWorkSubmit}>
              <ModalInput label="Title" value={workForm.title} onChange={e => setWorkForm({...workForm, title: e.target.value})} required placeholder="e.g. Nike Air Max Review" />
              <ModalInput label="Image URL (Optional)" value={workForm.imageUrl} onChange={e => setWorkForm({...workForm, imageUrl: e.target.value})} placeholder="https://" />
              
              <div className="grid grid-cols-2 gap-4">
                <ModalInput label="Platform" value={workForm.platform} onChange={e => setWorkForm({...workForm, platform: e.target.value})} placeholder="e.g. YouTube" />
                <ModalInput label="Engagement/Views" value={workForm.engagement} onChange={e => setWorkForm({...workForm, engagement: e.target.value})} placeholder="e.g. 1.2M Views" />
              </div>
              
              <ModalInput label="Description" type="textarea" value={workForm.description} onChange={e => setWorkForm({...workForm, description: e.target.value})} placeholder="Describe the campaign and your role..." />
              
              <label className="flex items-center gap-3 p-4 bg-zinc-900 border border-zinc-800 rounded-xl cursor-pointer hover:border-violet-500/50 transition-colors">
                <input type="checkbox" checked={workForm.featured} onChange={e => setWorkForm({...workForm, featured: e.target.checked})} className="w-5 h-5 rounded border-zinc-700 text-violet-600 focus:ring-violet-600 bg-zinc-950" />
                <div>
                  <p className="text-sm font-semibold text-white">Feature this work</p>
                  <p className="text-xs text-zinc-500 mt-0.5">Show this at the top of your profile</p>
                </div>
              </label>
              
              <div className="mt-8 flex gap-3">
                <button type="button" onClick={() => setIsAddWorkOpen(false)} className="flex-1 py-3 bg-zinc-900 border border-zinc-800 text-white rounded-xl font-semibold hover:bg-zinc-800 transition-colors">Cancel</button>
                <button type="submit" disabled={formLoading} className="flex-1 py-3 bg-violet-600 text-white rounded-xl font-bold shadow-lg shadow-violet-500/20 hover:bg-violet-500 disabled:opacity-50 transition-all">
                  {formLoading ? 'Adding...' : 'Add to Portfolio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </DashboardLayout>
  );
};

export default CreatorDashboard;
