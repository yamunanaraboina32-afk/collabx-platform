import { useState, useEffect } from 'react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebase';
import { collection, query, where, getDocs, doc, deleteDoc, orderBy, getDoc } from 'firebase/firestore';
import { Bookmark, Users, ExternalLink, Image as ImageIcon, Trash2, X, Globe, MapPin } from 'lucide-react';

const BrandShortlist = () => {
  const { currentUser } = useAuth();
  
  const [shortlists, setShortlists] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State
  const [selectedCreator, setSelectedCreator] = useState(null);
  const [creatorPortfolio, setCreatorPortfolio] = useState([]);
  const [portfolioLoading, setPortfolioLoading] = useState(false);
  const [fetchingProfile, setFetchingProfile] = useState(false);

  const fetchShortlists = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const shortRef = collection(db, 'shortlists');
      const q = query(shortRef, where('brandId', '==', currentUser.uid), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      setShortlists(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      if (err.code === 'failed-precondition') {
        const shortRef = collection(db, 'shortlists');
        const snap = await getDocs(query(shortRef, where('brandId', '==', currentUser.uid)));
        setShortlists(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => (b.createdAt?.seconds||0) - (a.createdAt?.seconds||0)));
      } else {
        console.error('Error fetching shortlists:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShortlists();
  }, [currentUser]);

  // Fetch full profile and portfolio when "View Profile" is clicked
  const handleViewProfile = async (creatorId) => {
    setFetchingProfile(true);
    try {
      const userRef = doc(db, 'users', creatorId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const creatorData = { id: userSnap.id, ...userSnap.data() };
        setSelectedCreator(creatorData);
        
        // Fetch portfolio
        setPortfolioLoading(true);
        try {
          const portRef = collection(db, 'portfolio');
          const q = query(portRef, where('userId', '==', creatorId), orderBy('createdAt', 'desc'));
          const snap = await getDocs(q);
          setCreatorPortfolio(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        } catch (portErr) {
          if (portErr.code === 'failed-precondition') {
            const portRef = collection(db, 'portfolio');
            const snap = await getDocs(query(portRef, where('userId', '==', creatorId)));
            setCreatorPortfolio(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => (b.createdAt?.seconds||0) - (a.createdAt?.seconds||0)));
          }
        } finally {
          setPortfolioLoading(false);
        }
      } else {
        alert("Creator profile no longer exists.");
      }
    } catch (err) {
      console.error("Error fetching creator details:", err);
    } finally {
      setFetchingProfile(false);
    }
  };

  const handleRemove = async (shortlistId) => {
    if (!window.confirm("Remove this creator from your shortlist?")) return;
    try {
      await deleteDoc(doc(db, 'shortlists', shortlistId));
      setShortlists(prev => prev.filter(s => s.id !== shortlistId));
    } catch (err) {
      console.error("Error removing from shortlist:", err);
    }
  };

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
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Bookmark className="text-violet-500" size={28} />
          My Shortlist
        </h1>
        <p className="text-zinc-400 text-sm mt-1">Saved creators you are interested in collaborating with</p>
      </div>

      {shortlists.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col items-center justify-center py-20 text-center px-4">
          <div className="w-20 h-20 bg-zinc-800 rounded-full flex items-center justify-center mb-4 text-zinc-600">
            <Bookmark size={32} />
          </div>
          <h3 className="text-white text-xl font-bold mb-2">No shortlisted creators</h3>
          <p className="text-zinc-500 text-sm mb-6 max-w-sm">
            You haven't saved any creators yet. Head over to the Creators page to browse and shortlist profiles.
          </p>
          <button 
            onClick={() => window.location.href = '/brand-creators'}
            className="px-6 py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold shadow-lg shadow-violet-500/20 transition-all"
          >
            Discover Creators
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {shortlists.map(item => {
            const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.creatorName || 'Creator')}&background=7c3aed&color=fff&size=150`;
            return (
              <div key={item.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-violet-500/50 transition-colors flex flex-col group relative">
                
                <button 
                  onClick={() => handleRemove(item.id)}
                  className="absolute top-4 right-4 p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                  title="Remove from shortlist"
                >
                  <Trash2 size={16} />
                </button>

                <div className="flex items-center gap-4 mb-6 mt-2">
                  <img src={avatarUrl} alt={item.creatorName} className="w-16 h-16 rounded-full ring-4 ring-zinc-800 group-hover:ring-violet-500/50 transition-all" />
                  <div>
                    <h3 className="font-bold text-lg text-white truncate max-w-[150px]">{item.creatorName || 'Creator'}</h3>
                    <p className="text-sm font-semibold text-violet-400 truncate">{item.niche || 'General Niche'}</p>
                  </div>
                </div>
                
                <div className="mt-auto pt-4 border-t border-zinc-800 flex items-center justify-between">
                  <div className="text-xs">
                    <p className="text-zinc-500 font-medium">Followers</p>
                    <p className="text-zinc-200 font-bold">{item.followers || 'N/A'}</p>
                  </div>
                  <button 
                    onClick={() => handleViewProfile(item.creatorId)}
                    disabled={fetchingProfile}
                    className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-bold rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
                  >
                    View Profile <ExternalLink size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Creator Profile & Portfolio Modal ── */}
      {selectedCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setSelectedCreator(null)}>
          <div className="bg-zinc-950 border border-zinc-800 rounded-3xl max-w-5xl w-full h-[90vh] flex flex-col overflow-hidden relative shadow-2xl" onClick={e => e.stopPropagation()}>
            
            <div className="flex items-center justify-between p-6 border-b border-zinc-800 bg-zinc-900/50">
              <div className="flex items-center gap-4">
                <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(selectedCreator.name || 'Creator')}&background=7c3aed&color=fff&size=100`} alt={selectedCreator.name} className="w-12 h-12 rounded-full" />
                <div>
                  <h2 className="text-xl font-bold text-white leading-tight">{selectedCreator.name || 'Creator'}</h2>
                  <p className="text-sm text-violet-400 font-semibold">{selectedCreator.niche || 'Not specified'}</p>
                </div>
              </div>
              <button onClick={() => setSelectedCreator(null)} className="p-2 bg-zinc-900 text-zinc-400 hover:text-white rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8 hide-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                
                <div className="md:col-span-1 space-y-6">
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                    <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-4">About Creator</h3>
                    <p className="text-sm text-zinc-200 leading-relaxed mb-6 whitespace-pre-wrap">
                      {selectedCreator.bio || 'No bio provided.'}
                    </p>
                    
                    <div className="space-y-4 pt-4 border-t border-zinc-800/50">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500 text-sm font-medium">Followers</span>
                        <span className="text-white font-bold">{selectedCreator.followers || 'N/A'}</span>
                      </div>
                      
                      {selectedCreator.location && (
                        <div className="flex items-center gap-2 text-sm text-zinc-300">
                          <MapPin size={16} className="text-violet-400" /> {selectedCreator.location}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 pt-6 border-t border-zinc-800/50">
                      <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Social Links</h3>
                      
                      <div className="flex flex-col gap-3">
                        {selectedCreator.socialLinks?.instagram && (
                          <a 
                            href={selectedCreator.socialLinks.instagram} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-sm font-medium text-pink-400 hover:text-pink-300 transition-colors"
                          >
                            <ExternalLink size={16} /> Visit Instagram
                          </a>
                        )}
                        
                        {selectedCreator.socialLinks?.youtube && (
                          <a 
                            href={selectedCreator.socialLinks.youtube} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-sm font-medium text-red-400 hover:text-red-300 transition-colors"
                          >
                            <ExternalLink size={16} /> Visit YouTube
                          </a>
                        )}

                        {(selectedCreator.socialLinks?.website || selectedCreator.website) && (
                          <a 
                            href={selectedCreator.socialLinks?.website || selectedCreator.website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-sm font-medium text-violet-400 hover:text-violet-300 transition-colors"
                          >
                            <Globe size={16} /> Visit Website
                          </a>
                        )}

                        {!selectedCreator.socialLinks?.instagram && 
                         !selectedCreator.socialLinks?.youtube && 
                         !selectedCreator.socialLinks?.website && 
                         !selectedCreator.website && (
                          <span className="text-sm text-zinc-500 italic">No social links available</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <h3 className="text-lg font-bold text-white mb-4">Portfolio Highlights</h3>
                  
                  {portfolioLoading ? (
                    <div className="flex items-center justify-center h-48 bg-zinc-900 border border-zinc-800 rounded-2xl">
                      <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : creatorPortfolio.length === 0 ? (
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col items-center justify-center py-16 text-center px-4">
                      <ImageIcon size={32} className="text-zinc-700 mb-3" />
                      <p className="text-zinc-400 font-medium">No portfolio items available.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {creatorPortfolio.map(item => (
                        <div key={item.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden group">
                          <div className="aspect-video bg-zinc-800 relative overflow-hidden">
                            {item.mediaLink || item.imageUrl ? (
                              <img src={item.mediaLink || item.imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-600"><ImageIcon size={32} /></div>
                            )}
                            <div className="absolute top-2 left-2 bg-black/70 backdrop-blur-md px-2 py-1 rounded text-[10px] font-bold text-white uppercase tracking-wider">
                              {item.platform || 'General'}
                            </div>
                          </div>
                          <div className="p-4">
                            <h4 className="font-bold text-white text-sm truncate mb-1">{item.title || "No Title"}</h4>
                            <div className="flex justify-between items-center mt-2">
                              <span className="text-xs text-zinc-500 font-medium">Engagement</span>
                              <span className="text-xs font-bold text-emerald-400">{item.engagement || '0'}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default BrandShortlist;
