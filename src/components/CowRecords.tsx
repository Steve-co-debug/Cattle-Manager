import React, { useState, useEffect, useRef } from 'react';
import { db, collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, User } from '../lib/firebase';
import { Cow, Farm } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Search, Filter, MoreVertical, Edit2, Trash2, Camera, Upload, X, ChevronLeft, ChevronRight, User as UserIcon, Beef } from 'lucide-react';

interface Props {
  user: User;
  farm: Farm;
}

export default function CowRecords({ user, farm }: Props) {
  const [cows, setCows] = useState<Cow[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCow, setEditingCow] = useState<Cow | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [formData, setFormData] = useState({
    tagNumber: '',
    name: '',
    birthDate: '',
    color: '',
    brand: '',
    boughtFrom: '',
    motherId: '',
    pictureUrl: ''
  });

  useEffect(() => {
    if (!farm) return;
    const q = query(collection(db, 'cows'), where('farmId', '==', farm.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setCows(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Cow)));
    });
    return () => unsubscribe();
  }, [farm]);

  useEffect(() => {
    if (editingCow) {
      setFormData({
        tagNumber: editingCow.tagNumber,
        name: editingCow.name,
        birthDate: editingCow.birthDate,
        color: editingCow.color,
        brand: editingCow.brand,
        boughtFrom: editingCow.boughtFrom,
        motherId: editingCow.motherId || '',
        pictureUrl: editingCow.pictureUrl || ''
      });
    } else {
      setFormData({ tagNumber: '', name: '', birthDate: '', color: '', brand: '', boughtFrom: '', motherId: '', pictureUrl: '' });
    }
  }, [editingCow]);

  const calculateAge = (birthDate: string) => {
    if (!birthDate) return 'N/A';
    const birth = new Date(birthDate);
    const today = new Date();
    let years = today.getFullYear() - birth.getFullYear();
    let months = today.getMonth() - birth.getMonth();
    if (months < 0 || (months === 0 && today.getDate() < birth.getDate())) {
      years--;
      months += 12;
    }
    return years > 0 ? `${years}y ${months}m` : `${months}m`;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCow) {
        await updateDoc(doc(db, 'cows', editingCow.id), {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'cows'), {
          ...formData,
          farmId: farm.id,
          createdBy: user.uid,
          createdAt: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      setEditingCow(null);
      setFormData({ tagNumber: '', name: '', birthDate: '', color: '', brand: '', boughtFrom: '', motherId: '', pictureUrl: '' });
    } catch (error) {
      console.error('Error saving cow:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this record?')) {
      await deleteDoc(doc(db, 'cows', id));
    }
  };

  const startCamera = async () => {
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.error("Camera error:", err);
    }
  };

  const takePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0);
      const photoUrl = canvas.toDataURL('image/jpeg');
      setFormData({ ...formData, pictureUrl: photoUrl });
      stopCamera();
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
    }
    setIsCameraActive(false);
  };

  const filteredCows = cows.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.tagNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Herd Records</h2>
          <p className="text-slate-500 font-medium text-sm">Inventory management and tracking</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl font-bold uppercase text-xs tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
        >
          <Plus className="w-4 h-4" />
          Add New Cow
        </button>
      </div>

      <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex-1 flex items-center gap-3 px-4 py-2 bg-slate-50 rounded-xl">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by tag number, name, or breed..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent border-none focus:ring-0 w-full text-xs font-bold text-slate-700 placeholder:text-slate-400"
          />
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button className="px-3 py-1.5 bg-white shadow-sm rounded-md text-[10px] font-black uppercase tracking-tighter text-slate-900">Active Herd</button>
          <button className="px-3 py-1.5 text-slate-500 text-[10px] font-black uppercase tracking-tighter hover:text-slate-700">Archived</button>
        </div>
        <button className="p-2.5 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors">
          <Filter className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Cow Info</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Age</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Mother</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              <AnimatePresence>
                {filteredCows.map((cow) => (
                  <motion.tr
                    key={cow.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 flex-shrink-0">
                          {cow.pictureUrl ? (
                            <img src={cow.pictureUrl} alt={cow.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Beef className="w-5 h-5 text-slate-300" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900 leading-none mb-1">{cow.name}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">#{cow.tagNumber} • {cow.color}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <span className="text-xs font-black text-slate-700">{calculateAge(cow.birthDate)}</span>
                    </td>
                    <td className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-tighter">
                      {cow.motherId || '--'}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => { setEditingCow(cow); setIsModalOpen(true); }}
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => handleDelete(cow.id)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {filteredCows.length === 0 && (
            <div className="p-20 text-center">
              <Beef className="w-12 h-12 text-slate-200 mx-auto mb-4" />
              <p className="text-slate-400 text-sm font-bold uppercase tracking-widest">No records found matching your query</p>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setIsModalOpen(false); setEditingCow(null); stopCamera(); }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">
                  {editingCow ? 'Modify Record' : 'Registry Entry'}
                </h3>
                <button onClick={() => { setIsModalOpen(false); setEditingCow(null); stopCamera(); }} className="p-2 hover:bg-slate-50 rounded-xl">
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-8 overflow-y-auto space-y-6">
                <div className="flex flex-col items-center mb-8">
                  <div className="w-32 h-32 bg-slate-50 rounded-3xl relative overflow-hidden group border border-slate-200">
                    {formData.pictureUrl ? (
                      <img src={formData.pictureUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Camera className="w-10 h-10 text-slate-300" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                      <button type="button" onClick={startCamera} className="p-2 bg-white rounded-lg text-slate-900">
                        <Camera className="w-5 h-5" />
                      </button>
                      <label className="p-2 bg-white rounded-lg text-slate-900 cursor-pointer">
                        <Upload className="w-5 h-5" />
                        <input type="file" className="hidden" accept="image/*" onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (re) => setFormData({ ...formData, pictureUrl: re.target?.result as string });
                            reader.readAsDataURL(file);
                          }
                        }} />
                      </label>
                    </div>
                  </div>
                  {isCameraActive && (
                    <div className="mt-4 w-full max-w-sm">
                      <video ref={videoRef} autoPlay playsInline className="w-full h-48 bg-slate-900 rounded-2xl object-cover" />
                      <div className="flex gap-2 mt-2">
                        <button type="button" onClick={takePhoto} className="flex-1 bg-slate-900 text-white py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">Capture</button>
                        <button type="button" onClick={stopCamera} className="flex-1 bg-slate-200 text-slate-800 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">Cancel</button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tag Number</label>
                    <input
                      required
                      type="text"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 transition-all text-sm font-bold text-slate-800"
                      placeholder="e.g. CM-001"
                      value={formData.tagNumber}
                      onChange={e => setFormData({ ...formData, tagNumber: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Name</label>
                    <input
                      required
                      type="text"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 transition-all text-sm font-bold text-slate-800"
                      placeholder="e.g. Daisy"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Birth Date</label>
                    <input
                      required
                      type="date"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 transition-all text-sm font-bold text-slate-800"
                      value={formData.birthDate}
                      onChange={e => setFormData({ ...formData, birthDate: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Coloring</label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 transition-all text-sm font-bold text-slate-800"
                      placeholder="e.g. Brown & White"
                      value={formData.color}
                      onChange={e => setFormData({ ...formData, color: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Source/Brand</label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 transition-all text-sm font-bold text-slate-800"
                      placeholder="e.g. West Farm"
                      value={formData.brand}
                      onChange={e => setFormData({ ...formData, brand: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Maternal Anchor</label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 transition-all text-sm font-bold text-slate-800"
                      placeholder="Mother Tag No."
                      value={formData.motherId}
                      onChange={e => setFormData({ ...formData, motherId: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Acquisition Source</label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 transition-all text-sm font-bold text-slate-800"
                      placeholder="Leave blank if farm-born"
                      value={formData.boughtFrom}
                      onChange={e => setFormData({ ...formData, boughtFrom: e.target.value })}
                    />
                  </div>
                </div>

                <div className="pt-8 border-t border-slate-100 flex gap-4">
                  <button
                    type="button"
                    onClick={() => { setIsModalOpen(false); setEditingCow(null); stopCamera(); }}
                    className="flex-1 px-6 py-4 bg-slate-100 text-slate-500 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-colors"
                  >
                    Abort
                  </button>
                  <button
                    type="submit"
                    className="flex-[2] px-6 py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
                  >
                    {editingCow ? 'Commit Update' : 'Initialize Record'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
