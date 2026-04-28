import { useState, useEffect } from 'react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { Briefcase, Plus, X, Image as ImageIcon, ExternalLink, Trash2 } from 'lucide-react';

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

const CreatorPortfolio = () => {
  const { currentUser } = useAuth();
  const [portfolio, setPortfolio] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [isAddWorkOpen, setIsAddWorkOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [formLoading, setFormLoading] = useState(false);

  const [workForm, setWorkForm] = useState({
    title: '', description: '', mediaLink: '', platform: '', engagement: '', featured: false
  });

  const fetchPortfolio = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const portRef = collection(db, 'portfolio');
      const q = query(portRef, where('userId', '==', currentUser.uid), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      setPortfolio(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      if (err.code === 'failed-precondition') {
        const portRef = collection(db, 'portfolio');
        const snap = await getDocs(query(portRef, where('userId', '==', currentUser.uid)));
        setPortfolio(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => (b.createdAt?.seconds||0) - (a.createdAt?.seconds||0)));
      } else {
        console.error("Error fetching portfolio:", err);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPortfolio();
  }, [currentUser]);

  const handleAddWorkSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const newItem = {
        title: workForm.title || "No Title",
        description: workForm.description || "",
        mediaLink: workForm.mediaLink || "",
        platform: workForm.platform || "Other",
        engagement: workForm.engagement || "0",
        featured: workForm.featured || false,
        userId: currentUser.uid,
        createdAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, 'portfolio'), newItem);
      
      setPortfolio(prev => [{ id: docRef.id, ...newItem }, ...prev]);
      setIsAddWorkOpen(false);
      setWorkForm({ title: '', description: '', mediaLink: '', platform: '', engagement: '', featured: false });
    } catch (error) {
      console.error("Error adding portfolio item:", error);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteItem = async (id, e) => {
    e.stopPropagation(); // Prevent opening modal
    if (!window.confirm("Are you sure you want to delete this portfolio item?")) return;
    
    try {
      await deleteDoc(doc(db, 'portfolio', id));
      setPortfolio(prev => prev.filter(item => item.id !== id));
      if (selectedItem?.id === id) setSelectedItem(null);
    } catch (err) {
      console.error("Error deleting portfolio item:", err);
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

  const featuredItems = portfolio.filter(item => item.featured);
  const regularItems = portfolio.filter(item => !item.featured);

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Briefcase className="text-violet-500" size={28} />
            My Portfolio
          </h1>
          <p className="text-zinc-400 text-sm mt-1">Showcase your best work to brands</p>
        </div>
        <button 
          onClick={() => setIsAddWorkOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-violet-500/20 transition-all whitespace-nowrap"
        >
          <Plus size={18} /> Add Work
        </button>
      </div>

      {portfolio.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col items-center justify-center py-20 text-center px-4">
          <div className="w-20 h-20 bg-zinc-800 rounded-full flex items-center justify-center mb-4 text-zinc-600">
            <ImageIcon size={32} />
          </div>
          <h3 className="text-white text-xl font-bold mb-2">No portfolio yet</h3>
          <p className="text-zinc-500 text-sm mb-6 max-w-sm">
            Upload images, videos, and stats from your past collaborations to build your profile.
          </p>
          <button 
            onClick={() => setIsAddWorkOpen(true)}
            className="px-6 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-bold rounded-xl transition-colors"
          >
            Add Your First Item
          </button>
        </div>
      ) : (
        <div className="space-y-12">
          
          {/* Featured Section */}
          {featuredItems.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                🔥 Featured Work
              </h2>
              <div className="flex gap-6 overflow-x-auto pb-6 snap-x hide-scrollbar">
                {featuredItems.map((item) => (
                  <div 
                    key={item.id} 
                    className="min-w-[300px] sm:min-w-[360px] bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden snap-start group cursor-pointer hover:border-violet-500/50 transition-all hover:-translate-y-1 relative" 
                    onClick={() => setSelectedItem(item)}
                  >
                    <div className="h-48 overflow-hidden relative bg-zinc-800">
                      {item.mediaLink || item.imageUrl ? (
                        <img src={item.mediaLink || item.imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600"><ImageIcon size={48} /></div>
                      )}
                      <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-bold text-white uppercase tracking-wider">
                        {item.platform || 'General'}
                      </div>
                      <button 
                        onClick={(e) => handleDeleteItem(item.id, e)}
                        className="absolute top-3 right-3 p-2 bg-black/70 backdrop-blur-md text-zinc-400 hover:text-red-400 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="p-5 flex flex-col justify-between">
                      <div>
                        <h3 className="text-lg font-bold text-white truncate mb-1">{item.title || "No Title"}</h3>
                        <p className="text-sm text-zinc-400 line-clamp-2">{item.description || "No description provided"}</p>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-xs font-semibold text-zinc-500">
                        <span className="text-emerald-400">{item.engagement} Engagement</span>
                        <span className="flex items-center gap-1 group-hover:text-violet-400 transition-colors">View Details <ExternalLink size={12} /></span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Regular Grid */}
          <section>
            {featuredItems.length > 0 && <h2 className="text-lg font-bold text-white mb-4">All Portfolio Items</h2>}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {portfolio.map((item) => (
                <div 
                  key={item.id} 
                  className="aspect-square bg-zinc-900 rounded-2xl overflow-hidden relative group cursor-pointer border border-zinc-800"
                  onClick={() => setSelectedItem(item)}
                >
                  {item.mediaLink || item.imageUrl ? (
                    <img src={item.mediaLink || item.imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-zinc-800 to-zinc-900 flex items-center justify-center text-zinc-600"><ImageIcon size={32} /></div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-violet-400 mb-1">{item.platform}</span>
                    <h3 className="font-bold text-white text-sm truncate">{item.title}</h3>
                  </div>
                  <button 
                    onClick={(e) => handleDeleteItem(item.id, e)}
                    className="absolute top-2 right-2 p-1.5 bg-black/70 backdrop-blur-md text-zinc-400 hover:text-red-400 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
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
              <ModalInput label="Title" value={workForm.title} onChange={e => setWorkForm({...workForm, title: e.target.value})} required placeholder="e.g. Nike Summer Ad" />
              <ModalInput label="Media Link (Image/Video URL)" value={workForm.mediaLink} onChange={e => setWorkForm({...workForm, mediaLink: e.target.value})} placeholder="https://" />
              
              <div className="grid grid-cols-2 gap-4">
                <ModalInput label="Platform" value={workForm.platform} onChange={e => setWorkForm({...workForm, platform: e.target.value})} placeholder="e.g. Instagram" />
                <ModalInput label="Engagement (Likes/Views)" value={workForm.engagement} onChange={e => setWorkForm({...workForm, engagement: e.target.value})} placeholder="e.g. 50K Views" />
              </div>
              
              <ModalInput label="Description" type="textarea" value={workForm.description} onChange={e => setWorkForm({...workForm, description: e.target.value})} placeholder="Describe your creative process..." />
              
              <label className="flex items-center gap-4 p-4 bg-zinc-900 border border-zinc-800 rounded-xl cursor-pointer hover:border-violet-500/50 transition-colors">
                <input type="checkbox" checked={workForm.featured} onChange={e => setWorkForm({...workForm, featured: e.target.checked})} className="w-5 h-5 rounded border-zinc-700 text-violet-600 focus:ring-violet-600 bg-zinc-950" />
                <div>
                  <p className="text-sm font-bold text-white">Feature this work</p>
                  <p className="text-xs text-zinc-500 mt-0.5">Show this prominently at the top of your portfolio</p>
                </div>
              </label>
              
              <div className="mt-8 flex gap-3">
                <button type="button" onClick={() => setIsAddWorkOpen(false)} className="flex-1 py-3 bg-zinc-900 border border-zinc-800 text-white rounded-xl font-bold hover:bg-zinc-800 transition-colors">Cancel</button>
                <button type="submit" disabled={formLoading} className="flex-1 py-3 bg-violet-600 text-white rounded-xl font-bold shadow-lg shadow-violet-500/20 hover:bg-violet-500 disabled:opacity-50 transition-all">
                  {formLoading ? 'Saving...' : 'Add to Portfolio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Detail Modal ── */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md" onClick={() => setSelectedItem(null)}>
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col md:flex-row relative shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setSelectedItem(null)} className="absolute top-4 right-4 z-10 p-2 bg-black/50 backdrop-blur-md text-white rounded-full hover:bg-black/70 transition-colors">
              <X size={20} />
            </button>
            <div className="w-full md:w-3/5 bg-black relative flex items-center justify-center min-h-[300px]">
               {selectedItem.mediaLink || selectedItem.imageUrl ? (
                 <img src={selectedItem.mediaLink || selectedItem.imageUrl} alt={selectedItem.title} className="max-w-full max-h-[90vh] object-contain" />
               ) : (
                 <div className="text-zinc-600 flex flex-col items-center"><ImageIcon size={64} className="mb-4 opacity-50" /><p className="text-sm font-semibold">No Media Provided</p></div>
               )}
            </div>
            <div className="w-full md:w-2/5 p-8 flex flex-col overflow-y-auto hide-scrollbar">
              <span className="inline-block px-3 py-1 bg-violet-500/10 text-violet-400 text-xs font-bold rounded-lg w-fit uppercase tracking-wider mb-4">
                {selectedItem.platform || "Platform"}
              </span>
              <h3 className="text-3xl font-bold text-white mb-4 leading-tight">{selectedItem.title || "No Title"}</h3>
              
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 mb-6">
                 <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">Engagement</p>
                 <p className="text-2xl font-bold text-emerald-400">{selectedItem.engagement || '0'}</p>
              </div>

              <h4 className="text-sm font-bold text-white mb-2">Description</h4>
              <p className="text-zinc-400 text-sm leading-relaxed mb-6 whitespace-pre-wrap">
                {selectedItem.description || 'No description provided.'}
              </p>
              
              <div className="mt-auto pt-6 border-t border-zinc-800 flex justify-end">
                <button 
                  onClick={(e) => handleDeleteItem(selectedItem.id, e)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                >
                  <Trash2 size={16} /> Delete Project
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </DashboardLayout>
  );
};

export default CreatorPortfolio;
