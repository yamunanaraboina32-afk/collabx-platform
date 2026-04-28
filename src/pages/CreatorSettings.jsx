import { useState, useEffect } from 'react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { Settings, Save, CheckCircle2 } from 'lucide-react';

const ModalInput = ({ label, type = "text", ...props }) => (
  <div className="mb-5">
    <label className="block text-sm font-medium text-zinc-400 mb-2">{label}</label>
    {type === 'textarea' ? (
      <textarea 
        className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 placeholder-zinc-600 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors resize-none h-32"
        {...props}
      />
    ) : (
      <input 
        type={type}
        className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-100 placeholder-zinc-600 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors"
        {...props}
      />
    )}
  </div>
);

const CreatorSettings = () => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    niche: '',
    followers: '',
    location: '',
    website: ''
  });

  useEffect(() => {
    const fetchUserData = async () => {
      if (!currentUser) return;
      try {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setFormData({
            name: data.name || '',
            bio: data.bio || '',
            niche: data.niche || '',
            followers: data.followers || '',
            location: data.location || '',
            website: data.socialLinks?.website || data.website || ''
          });
        }
      } catch (error) {
        console.error("Error fetching user settings:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [currentUser]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    try {
      const docRef = doc(db, 'users', currentUser.uid);
      
      // Update doc, structuring website inside socialLinks to match standard if needed,
      // or maintaining backwards compatibility
      await updateDoc(docRef, {
        name: formData.name,
        bio: formData.bio,
        niche: formData.niche,
        followers: formData.followers,
        location: formData.location,
        'socialLinks.website': formData.website
      });

      setSuccessMsg('Profile updated successfully');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (error) {
      console.error("Error updating settings:", error);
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
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Settings className="text-violet-500" size={28} />
            Account Settings
          </h2>
        </div>

        {successMsg && (
          <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-3 text-emerald-400 font-medium animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 size={20} />
            {successMsg}
          </div>
        )}

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 md:p-8">
          <form onSubmit={handleSave}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
              <ModalInput
                label="Full Name"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="Your name"
              />
              <ModalInput
                label="Niche / Category"
                value={formData.niche}
                onChange={e => setFormData({ ...formData, niche: e.target.value })}
                placeholder="e.g. Tech, Fashion, Fitness"
              />
              <ModalInput
                label="Followers Count"
                value={formData.followers}
                onChange={e => setFormData({ ...formData, followers: e.target.value })}
                placeholder="e.g. 100K"
              />
              <ModalInput
                label="Location"
                value={formData.location}
                onChange={e => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. Mumbai, India"
              />
            </div>

            <ModalInput
              label="Website or Social Link"
              value={formData.website}
              onChange={e => setFormData({ ...formData, website: e.target.value })}
              placeholder="https://..."
            />

            <ModalInput
              label="Bio"
              type="textarea"
              value={formData.bio}
              onChange={e => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Tell brands about yourself, your content, and your audience..."
            />

            <div className="mt-8 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-6 py-3 bg-violet-600 text-white rounded-xl font-bold shadow-lg shadow-violet-500/20 hover:bg-violet-500 disabled:opacity-50 transition-all"
              >
                <Save size={18} />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CreatorSettings;
