import { useState, useEffect } from 'react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebase';
import { collection, query, where, getDocs, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { Users, Search, ExternalLink, Image as ImageIcon, BookmarkPlus, X, Globe, MapPin } from 'lucide-react';

const BrandCreators = () => {
  const { currentUser } = useAuth();
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modal State
  const [selectedCreator, setSelectedCreator] = useState(null);
  const [creatorPortfolio, setCreatorPortfolio] = useState([]);
  const [portfolioLoading, setPortfolioLoading] = useState(false);
  const [shortlistLoading, setShortlistLoading] = useState(false);

  // Fetch all creators on mount
  useEffect(() => {
    const fetchCreators = async () => {
      if (!currentUser) return;
      setLoading(true);
      try {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('role', '==', 'creator'));
        const snap = await getDocs(q);
        setCreators(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error('Error fetching creators:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCreators();
  }, [currentUser]);

  // Fetch portfolio when a creator is selected
  useEffect(() => {
    if (!selectedCreator) {
      setCreatorPortfolio([]);
      return;
    }
    
    const fetchPortfolio = async () => {
      setPortfolioLoading(true);
      try {
        const portRef = collection(db, 'portfolio');
        const q = query(portRef, where('userId', '==', selectedCreator.id), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        setCreatorPortfolio(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        if (err.code === 'failed-precondition') {
          const portRef = collection(db, 'portfolio');
          const snap = await getDocs(query(portRef, where('userId', '==', selectedCreator.id)));
          setCreatorPortfolio(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => (b.createdAt?.seconds||0) - (a.createdAt?.seconds||0)));
        } else {
          console.error("Error fetching creator portfolio:", err);
        }
      } finally {
        setPortfolioLoading(false);
      }
    };
    fetchPortfolio();
  }, [selectedCreator]);

  const filteredCreators = creators.filter(c => 
    (c.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.niche || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleShortlist = async () => {
    if (!selectedCreator || shortlistLoading) return;
    setShortlistLoading(true);
    try {
      const shortRef = collection(db, 'shortlists');
      const q = query(
        shortRef, 
        where('brandId', '==', currentUser.uid),
        where('creatorId', '==', selectedCreator.id)
      );
      const snap = await getDocs(q);

      let exists = false;
      if (!snap.empty) {
        exists = true;
      } else if (snap.empty === undefined) {
        // Fallback for failed precondition index
        const allSnap = await getDocs(query(shortRef, where('brandId', '==', currentUser.uid)));
        const docs = allSnap.docs.map(d => d.data());
        exists = docs.some(d => d.creatorId === selectedCreator.id);
      }

      if (exists) {
        alert("This creator is already in your shortlist.");
      } else {
        await addDoc(shortRef, {
          brandId: currentUser.uid,
          creatorId: selectedCreator.id,
          creatorName: selectedCreator.name || 'Unknown',
          niche: selectedCreator.niche || '',
          followers: selectedCreator.followers || '',
          createdAt: serverTimestamp(),
        });
        alert(`Shortlisted ${selectedCreator.name || 'Creator'} successfully!`);
      }
    } catch (err) {
      console.error("Error shortlisting creator:", err);
    } finally {
      setShortlistLoading(false);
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
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="text-violet-500" size={28} />
            Discover Creators
          </h1>
          <p className="text-zinc-400 text-sm mt-1">Find the perfect influencers for your brand campaigns</p>
        </div>
        
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder="Search by name or niche..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full sm:w-64 pl-10 pr-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all"
          />
        </div>
      </div>

      {filteredCreators.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col items-center justify-center py-20 text-center px-4">
          <div className="w-20 h-20 bg-zinc-800 rounded-full flex items-center justify-center mb-4 text-zinc-600">
            <Users size={32} />
          </div>
          <h3 className="text-white text-xl font-bold mb-2">No creators available</h3>
          <p className="text-zinc-500 text-sm mb-6 max-w-sm">
            {search ? 'No creators matched your search term.' : 'There are no creators currently signed up on the platform.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCreators.map(creator => {
            const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.name || 'Creator')}&background=7c3aed&color=fff&size=150`;
            return (
              <div key={creator.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-violet-500/50 transition-colors flex flex-col group">
                <div className="flex items-start gap-4 mb-4">
                  <img src={avatarUrl} alt={creator.name} className="w-14 h-14 rounded-full ring-2 ring-zinc-800 group-hover:ring-violet-500/50 transition-all" />
                  <div>
                    <h3 className="font-bold text-lg text-white truncate max-w-[150px]">{creator.name || 'Creator'}</h3>
                    <p className="text-sm font-semibold text-violet-400 truncate">{creator.niche || 'General Niche'}</p>
                  </div>
                </div>
                
                <p className="text-sm text-zinc-400 line-clamp-2 mb-4 min-h-[40px]">
                  {creator.bio || 'No bio provided.'}
                </p>
                
                <div className="mt-auto pt-4 border-t border-zinc-800 flex items-center justify-between">
                  <div className="text-xs">
                    <p className="text-zinc-500 font-medium">Followers</p>
                    <p className="text-zinc-200 font-bold">{creator.followers || 'N/A'}</p>
                  </div>
                  <button 
                    onClick={() => setSelectedCreator(creator)}
                    className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-bold rounded-lg transition-colors flex items-center gap-2"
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
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-zinc-800 bg-zinc-900/50">
              <div className="flex items-center gap-4">
                <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(selectedCreator.name || 'Creator')}&background=7c3aed&color=fff&size=100`} alt={selectedCreator.name} className="w-12 h-12 rounded-full" />
                <div>
                  <h2 className="text-xl font-bold text-white leading-tight">{selectedCreator.name || 'Creator'}</h2>
                  <p className="text-sm text-violet-400 font-semibold">{selectedCreator.niche || 'Not specified'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={handleShortlist}
                  disabled={shortlistLoading}
                  className="hidden sm:flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-violet-500/20 transition-colors disabled:opacity-50"
                >
                  <BookmarkPlus size={16} /> {shortlistLoading ? 'Saving...' : 'Shortlist Creator'}
                </button>
                <button onClick={() => setSelectedCreator(null)} className="p-2 bg-zinc-900 text-zinc-400 hover:text-white rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8 hide-scrollbar">
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Left Column: Profile Details */}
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
                  
                  {/* Mobile Shortlist Button */}
                  <button 
                    onClick={handleShortlist}
                    disabled={shortlistLoading}
                    className="w-full flex sm:hidden items-center justify-center gap-2 px-4 py-3 bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold rounded-xl shadow-lg transition-colors disabled:opacity-50"
                  >
                    <BookmarkPlus size={18} /> {shortlistLoading ? 'Saving...' : 'Shortlist Creator'}
                  </button>
                </div>

                {/* Right Column: Portfolio */}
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

export default BrandCreators;
