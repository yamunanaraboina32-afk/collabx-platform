import { useState, useEffect } from 'react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { Settings, Save, CheckCircle } from 'lucide-react';

const BrandSettings = () => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const [formData, setFormData] = useState({
    companyName: '',
    email: '',
    description: '',
    website: ''
  });

  useEffect(() => {
    const fetchProfile = async () => {
      if (!currentUser) return;
      try {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setFormData({
            companyName: data.companyName || data.name || '',
            email: data.email || currentUser.email || '',
            description: data.description || '',
            website: data.website || ''
          });
        } else {
          // fallback if document somehow doesn't exist but auth does
          setFormData(prev => ({ ...prev, email: currentUser.email || '' }));
        }
      } catch (err) {
        console.error('Error fetching brand profile:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [currentUser]);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setSuccess(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    setSaving(true);
    setSuccess(false);
    
    try {
      const docRef = doc(db, 'users', currentUser.uid);
      await updateDoc(docRef, {
        companyName: formData.companyName,
        name: formData.companyName, // Keep name in sync for backward compatibility if needed
        description: formData.description,
        website: formData.website,
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err) {
      console.error('Error updating brand profile:', err);
      alert('Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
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
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Settings className="text-violet-500" size={28} />
            Brand Settings
          </h1>
          <p className="text-zinc-400 text-sm mt-1">Manage your brand profile and preferences</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-2">Company / Brand Name</label>
                  <input
                    type="text"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors"
                    placeholder="e.g. Acme Corp"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-2">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-400 cursor-not-allowed opacity-70"
                    disabled
                  />
                  <p className="text-xs text-zinc-500 mt-1.5">Email cannot be changed directly.</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-2">Website</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="text-zinc-500">https://</span>
                  </div>
                  <input
                    type="text"
                    name="website"
                    value={formData.website.replace(/^https?:\/\//, '')}
                    onChange={(e) => {
                      const val = e.target.value;
                      handleChange({ target: { name: 'website', value: val ? `https://${val}` : '' } });
                    }}
                    className="w-full pl-16 pr-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors"
                    placeholder="www.yourbrand.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-2">Brand Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="4"
                  className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors resize-none"
                  placeholder="Tell creators what your brand is about, your mission, and the kind of content you love..."
                ></textarea>
              </div>

              <div className="pt-6 border-t border-zinc-800 flex items-center justify-between">
                <div>
                  {success && (
                    <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium animate-fade-in">
                      <CheckCircle size={16} /> Profile updated successfully
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold shadow-lg shadow-violet-500/20 transition-all disabled:opacity-50"
                >
                  <Save size={18} />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default BrandSettings;
