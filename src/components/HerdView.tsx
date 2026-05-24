import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, Search, Edit2, Trash2, SlidersHorizontal, Camera, 
  Upload, Tag, Calendar, HeartPulse, Info, X, Check, Copy 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Cattle, CattleType, HealthStatus } from '../types';
import { LocalDbService } from '../lib/localDb';

interface HerdViewProps {
  cattle: Cattle[];
  onSaveCattle: (animal: Cattle) => void;
  onDeleteCattle: (id: string) => void;
  isAddOpen: boolean;
  setIsAddOpen: (open: boolean) => void;
}

const PASTURE_PHOTO_PRESETS = [
  "https://images.unsplash.com/photo-1546445317-29f4545e6d49?q=80&w=400&auto=format&fit=crop", // Holstein
  "https://images.unsplash.com/photo-1570042225831-d98fa7577f1e?q=80&w=400&auto=format&fit=crop", // Sussex
  "https://images.unsplash.com/photo-1507624904557-d3198536734d?q=80&w=400&auto=format&fit=crop", // Guernsey
  "https://images.unsplash.com/photo-1516467508483-a7212febe31a?q=80&w=400&auto=format&fit=crop", // Calf Holstein
  "https://images.unsplash.com/photo-1527153818091-1a9638521e2a?q=80&w=400&auto=format&fit=crop", // Calf Black
  "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?q=80&w=400&auto=format&fit=crop",  // Calf Tan
];

export default function HerdView({
  cattle,
  onSaveCattle,
  onDeleteCattle,
  isAddOpen,
  setIsAddOpen
}: HerdViewProps) {
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteAnimalId, setConfirmDeleteAnimalId] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string>('All');
  const [selectedHealth, setSelectedHealth] = useState<string>('All');
  const [selectedBrand, setSelectedBrand] = useState<string>('All');

  // Editing animal state
  const [editingAnimal, setEditingAnimal] = useState<Cattle | null>(null);

  // Form Fields State
  const [formName, setFormName] = useState('');
  const [formTagNo, setFormTagNo] = useState('');
  const [formColor, setFormColor] = useState('');
  const [formType, setFormType] = useState<CattleType>('Cow');
  const [formDob, setFormDob] = useState('');
  const [formMotherTag, setFormMotherTag] = useState('');
  const [formHealth, setFormHealth] = useState<HealthStatus>('Healthy');
  const [formNotes, setFormNotes] = useState('');
  const [formImageUrl, setFormImageUrl] = useState(PASTURE_PHOTO_PRESETS[0]);
  const [formFrom, setFormFrom] = useState('');
  const [formBrand, setFormBrand] = useState('');

  // Usability state (Drags, camera overlays)
  const [isDragging, setIsDragging] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [videoError, setVideoError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isCopied, setIsCopied] = useState<string | null>(null);

  // Validation warnings
  const [validationError, setValidationError] = useState('');

  // Auto focus to parent/offspring when clicking references
  const filterByTag = (tag: string) => {
    setSearchQuery(tag);
    setSelectedType('All');
    setSelectedHealth('All');
    setSelectedBrand('All');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(text);
    setTimeout(() => setIsCopied(null), 2005);
  };

  // Watch drawer opens
  useEffect(() => {
    if (isAddOpen) {
      // Clear for new cattle
      setEditingAnimal(null);
      setFormName('');
      setFormTagNo('GV-' + Math.floor(1000 + Math.random() * 9000));
      setFormColor('Angus Black');
      setFormType('Cow');
      setFormDob(new Date().toISOString().split('T')[0]);
      setFormMotherTag('');
      setFormHealth('Healthy');
      setFormNotes('');
      setFormImageUrl(PASTURE_PHOTO_PRESETS[Math.floor(Math.random() * PASTURE_PHOTO_PRESETS.length)]);
      setFormFrom('');
      setFormBrand('');
      setValidationError('');
    }
  }, [isAddOpen]);

  // Handle Editing click
  const handleEditClick = (animal: Cattle) => {
    setEditingAnimal(animal);
    setFormName(animal.name);
    setFormTagNo(animal.tagNo);
    setFormColor(animal.color);
    setFormType(animal.type);
    setFormDob(animal.dob);
    setFormMotherTag(animal.motherTag || '');
    setFormHealth(animal.healthStatus);
    setFormNotes(animal.notes || '');
    setFormImageUrl(animal.imageUrl || PASTURE_PHOTO_PRESETS[0]);
    setFormFrom(animal.from || '');
    setFormBrand(animal.brand || '');
    setIsAddOpen(true);
    setValidationError('');
  };

  // Drag and Drop files upload handler
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setFormImageUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  // Camera Streams Capture Controls
  const startCameraStream = async () => {
    setVideoError('');
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.warn("Camera hardware unaccessible:", err);
      setVideoError("Camera access rejected or unavailable. Simulating offline photo generator...");
    }
  };

  const stopCameraStream = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
    }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoError) {
      // Simulate snapshot generator if camera wasn't allowed
      setFormImageUrl(PASTURE_PHOTO_PRESETS[Math.floor(Math.random() * PASTURE_PHOTO_PRESETS.length)]);
      stopCameraStream();
      return;
    }

    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setFormImageUrl(dataUrl);
      }
      stopCameraStream();
    }
  };

  // Form Submit Action
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    if (!formName.trim()) {
      setValidationError("Animal name is required");
      return;
    }
    if (!formTagNo.trim()) {
      setValidationError("Tag number code is required");
      return;
    }

    // Check unique tag No
    const duplicatedOption = cattle.find(c => c.tagNo.toLowerCase() === formTagNo.trim().toLowerCase() && (!editingAnimal || c.id !== editingAnimal.id));
    if (duplicatedOption) {
      setValidationError(`An animal with Tag ${formTagNo.toUpperCase()} is already registered as '${duplicatedOption.name}'`);
      return;
    }

    // Formulate final animal record object
    const finalAnimal: Cattle = {
      id: editingAnimal ? editingAnimal.id : "c-" + Math.random().toString(36).substring(2, 11),
      name: formName.trim(),
      tagNo: formTagNo.trim().toUpperCase(),
      color: formColor.trim() || 'Unspecified color',
      type: formType,
      dob: formDob || new Date().toISOString().split('T')[0],
      motherTag: formMotherTag.trim() ? formMotherTag.trim().toUpperCase() : undefined,
      offspringTags: editingAnimal ? (editingAnimal.offspringTags || []) : [],
      healthStatus: formHealth,
      notes: formNotes.trim(),
      imageUrl: formImageUrl,
      from: formFrom.trim() || undefined,
      brand: formBrand.trim() || undefined,
      farmId: editingAnimal ? editingAnimal.farmId : "farm-707",
      lastUpdated: new Date().toISOString()
    };

    onSaveCattle(finalAnimal);
    setIsAddOpen(false);
    setEditingAnimal(null);
  };

  // Get unique brands dynamically for filter options
  const uniqueBrands = ['All', ...new Set(
    cattle.map(c => c.brand?.trim()).filter(Boolean) as string[]
  )];

  // Filtering Logic
  const filteredCattle = cattle.filter((animal) => {
    const matchesSearch = 
      animal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      animal.tagNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      animal.color.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (animal.brand && animal.brand.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (animal.from && animal.from.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesType = selectedType === 'All' || animal.type === selectedType;
    const matchesHealth = selectedHealth === 'All' || animal.healthStatus === selectedHealth;
    const matchesBrand = selectedBrand === 'All' || (animal.brand && animal.brand.trim().toLowerCase() === selectedBrand.toLowerCase());

    return matchesSearch && matchesType && matchesHealth && matchesBrand;
  });

  return (
    <div className="space-y-6" id="herd-view-root">
      {/* Search and Filters Action Topbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl" id="herd-directory-filters-bar">
        {/* Search Panel */}
        <div className="relative flex-1" id="herd-search-wrapper">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4.5 h-4.5" />
          <input
            type="text"
            placeholder="Search cattle by tag number, name, or color coat..."
            id="cattle-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10.5 pr-4 py-2.5 bg-slate-950 border border-slate-850 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs bg-slate-800 px-1.5 py-0.5 rounded cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {/* Filters Selects Group */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto" id="filters-inner-group">
          {/* Type Select */}
          <div className={`relative flex items-center rounded-xl transition-all border h-10 ${
            selectedType !== 'All' 
              ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' 
              : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 focus-within:border-emerald-500'
          }`} id="type-filter-wrapper">
            <Tag className={`absolute left-3 w-3.5 h-3.5 pointer-events-none ${
              selectedType !== 'All' ? 'text-emerald-400' : 'text-slate-500'
            }`} />
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              id="selected-type-filter"
              className="bg-transparent text-xs font-semibold py-2 pl-9 pr-6 text-slate-200 focus:outline-none cursor-pointer h-full min-w-[125px] rounded-xl appearance-none"
            >
              <option value="All" className="bg-slate-900 text-slate-300">Type: All</option>
              <option value="Cow" className="bg-slate-900 text-slate-300">Cows 🥛</option>
              <option value="Bull" className="bg-slate-900 text-slate-300">Bulls 🐂</option>
              <option value="Heifer" className="bg-slate-900 text-slate-300">Heifers 🌾</option>
              <option value="Calf" className="bg-slate-900 text-slate-300">Calves 🍼</option>
              <option value="Steer" className="bg-slate-900 text-slate-300">Steers 🥩</option>
            </select>
            <span className="absolute right-3 text-[10px] text-slate-500 pointer-events-none">▼</span>
          </div>

          {/* Health Select */}
          <div className={`relative flex items-center rounded-xl transition-all border h-10 ${
            selectedHealth !== 'All' 
              ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' 
              : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 focus-within:border-emerald-500'
          }`} id="health-filter-wrapper">
            <HeartPulse className={`absolute left-3 w-3.5 h-3.5 pointer-events-none ${
              selectedHealth !== 'All' ? 'text-emerald-400' : 'text-slate-500'
            }`} />
            <select
              value={selectedHealth}
              onChange={(e) => setSelectedHealth(e.target.value)}
              id="selected-health-filter"
              className="bg-transparent text-xs font-semibold py-2 pl-9 pr-6 text-slate-200 focus:outline-none cursor-pointer h-full min-w-[130px] rounded-xl appearance-none"
            >
              <option value="All" className="bg-slate-900 text-slate-300">Health: All</option>
              <option value="Healthy" className="bg-slate-900 text-slate-300">Healthy 👍</option>
              <option value="Sick" className="bg-slate-900 text-slate-300">Sick 🚨</option>
              <option value="In Treatment" className="bg-slate-900 text-slate-300">Treatment 🧪</option>
              <option value="Pregnancy Check" className="bg-slate-900 text-slate-300">Pregnant 🐣</option>
            </select>
            <span className="absolute right-3 text-[10px] text-slate-500 pointer-events-none">▼</span>
          </div>

          {/* Brand Select */}
          <div className={`relative flex items-center rounded-xl transition-all border h-10 ${
            selectedBrand !== 'All' 
              ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' 
              : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 focus-within:border-emerald-500'
          }`} id="brand-filter-wrapper">
            <SlidersHorizontal className={`absolute left-3 w-3.5 h-3.5 pointer-events-none ${
              selectedBrand !== 'All' ? 'text-emerald-400' : 'text-slate-500'
            }`} />
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              id="selected-brand-filter"
              className="bg-transparent text-xs font-semibold py-2 pl-9 pr-6 text-slate-200 focus:outline-none cursor-pointer h-full min-w-[145px] rounded-xl appearance-none"
            >
              <option value="All" className="bg-slate-900 text-slate-300">Brand: All ({uniqueBrands.length > 1 ? uniqueBrands.length - 1 : 0})</option>
              {uniqueBrands.filter(b => b !== 'All').map(brand => (
                <option key={brand} value={brand} className="bg-slate-900 text-slate-200">{brand}</option>
              ))}
            </select>
            <span className="absolute right-3 text-[10px] text-slate-500 pointer-events-none">▼</span>
          </div>

          {/* Clean Reset Filters Button */}
          {(selectedType !== 'All' || selectedHealth !== 'All' || selectedBrand !== 'All') && (
            <button
              onClick={() => {
                setSelectedType('All');
                setSelectedHealth('All');
                setSelectedBrand('All');
              }}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border border-slate-700 h-10 shadow-sm"
              id="reset-herd-filters-btn"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          )}

          {/* Add Herd Member Button */}
          <button
            onClick={() => setIsAddOpen(true)}
            id="register-new-cattle-btn"
            className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-40 px-5 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-full flex items-center gap-2 shadow-2xl hover:scale-[1.03] active:scale-95 transition-all border border-emerald-500/10 cursor-pointer"
          >
            <Plus className="w-5 h-5 animate-pulse" />
            <span className="text-xs md:text-sm tracking-wide">Register Animal</span>
          </button>
        </div>
      </div>

      {/* Grid List Display */}
      {filteredCattle.length === 0 ? (
        <div className="py-24 text-center bg-slate-900 border border-slate-800 rounded-2xl" id="empty-herd-catalog">
          <Info className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No animals matching lookup options.</h3>
          <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto px-4">
            Try adjusting filters above, clear typing strings, or add a brand new livestock registration payload.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6" id="cattle-grid-list">
          {filteredCattle.map((animal) => {
            const ageString = LocalDbService.calculateAge(animal.dob);
            
            // Health colors mapper
            const healthMeta = {
              'Healthy': { bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', dot: 'bg-emerald-400' },
              'Sick': { bg: 'bg-rose-500/15 text-rose-400 border-rose-500/20 animate-pulse', dot: 'bg-rose-400' },
              'In Treatment': { bg: 'bg-blue-500/10 text-blue-400 border-blue-500/20', dot: 'bg-blue-400' },
              'Pregnancy Check': { bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20', dot: 'bg-indigo-400' },
              'Isolated': { bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20', dot: 'bg-amber-400' },
            }[animal.healthStatus] || { bg: 'bg-slate-500/10 text-slate-400 border-slate-500/20', dot: 'bg-slate-400' };

            return (
              <motion.div
                layout
                id={`animal-card-${animal.id}`}
                key={animal.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-755 hover:shadow-xl transition-all flex flex-col justify-between group"
              >
                {/* Header Picture Slot */}
                <div className="h-52 w-full bg-slate-950 relative overflow-hidden shrink-0" id="card-media">
                  <img
                    src={animal.imageUrl || PASTURE_PHOTO_PRESETS[0]}
                    alt={animal.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out select-none"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                    <span className="px-2.5 py-1 text-[10px] font-extrabold uppercase bg-slate-950/80 text-white rounded-lg border border-slate-700 backdrop-blur-sm shadow-md font-mono flex items-center gap-1">
                      <Tag className="w-3 h-3 text-emerald-400" /> {animal.tagNo}
                    </span>
                  </div>

                  {/* Settings / Edit Action icons overlays */}
                  <div className="absolute top-3 right-3 flex items-center gap-1 bg-slate-950/90 p-1 rounded-xl backdrop-blur-sm border border-slate-800">
                    {confirmDeleteAnimalId === animal.id ? (
                      <div className="flex items-center gap-1 animate-fade-in" id={`delete-animal-confirm-actions-${animal.id}`}>
                        <button
                          onClick={() => {
                            onDeleteCattle(animal.id);
                            setConfirmDeleteAnimalId(null);
                          }}
                          id={`confirm-delete-cattle-yes-${animal.id}`}
                          className="px-2 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[9px] rounded-lg transition-all cursor-pointer uppercase"
                        >
                          Delete?
                        </button>
                        <button
                          onClick={() => setConfirmDeleteAnimalId(null)}
                          id={`confirm-delete-cattle-cancel-${animal.id}`}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-350 font-bold text-[9px] rounded-lg border border-slate-700 transition-all cursor-pointer uppercase"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => handleEditClick(animal)}
                          id={`edit-animal-btn-${animal.id}`}
                          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
                          title="Edit Animal Profile"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setConfirmDeleteAnimalId(animal.id)}
                          id={`delete-animal-btn-${animal.id}`}
                          className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
                          title="De-register animal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Health status pill indicator overlay bottom */}
                  <div className="absolute bottom-3 left-3" id="health-card-pills">
                    <span className={`px-2.5 py-1 text-[10px] font-bold tracking-wide rounded-lg border flex items-center gap-1.5 ${healthMeta.bg}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${healthMeta.dot}`}></span>
                      {animal.healthStatus}
                    </span>
                  </div>
                </div>

                {/* Info Fields body */}
                <div className="p-4 flex-1 space-y-4 flex flex-col justify-between" id="card-main-body">
                  <div>
                    {/* Cow Name / Breed details */}
                    <div className="flex justify-between items-start" id="animal-identity-row">
                      <div>
                        <h4 className="font-semibold text-base text-white tracking-tight">{animal.name}</h4>
                        <p className="text-slate-400 text-xs mt-0.5 font-medium flex items-center gap-1.5">
                          <span className="text-emerald-400">🐄</span> {animal.type} &bull; {animal.color}
                        </p>
                      </div>
                      
                      {/* Interactive Copy code */}
                      <button 
                        onClick={() => copyToClipboard(animal.tagNo)}
                        className="text-slate-500 hover:text-slate-300 p-1 rounded hover:bg-slate-800"
                        title="Copy Tag"
                      >
                        {isCopied === animal.tagNo ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {/* Age / Date of Birth panel */}
                    <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-medium border-t border-slate-800/60 pt-3" id="animal-date-grid">
                      <div>
                        <span className="text-slate-500 block leading-none text-[10px] font-bold uppercase tracking-wider mb-1">Cattle DOB</span>
                        <div className="flex items-center gap-1 text-slate-300 font-mono text-xs">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" /> {animal.dob}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500 block leading-none text-[10px] font-bold uppercase tracking-wider mb-1">Audited Age</span>
                        <div className="text-emerald-400 font-semibold text-xs leading-none mt-1.5">
                          {ageString}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Pedigree Relations Blocks (Highly Crucial For automatic links) */}
                  <div className="space-y-2 bg-slate-950/40 p-3 rounded-xl border border-slate-850/80" id="pedigree-panel">
                    {/* Mother reference */}
                    <div className="flex items-center justify-between text-[11px]" id="mother-link-row">
                      <span className="text-slate-500 font-bold uppercase tracking-wide">Maternal Link:</span>
                      {animal.motherTag ? (
                        <button
                          onClick={() => filterByTag(animal.motherTag!)}
                          id={`zoom-mother-${animal.motherTag}`}
                          className="font-mono text-emerald-400 hover:underline hover:text-emerald-300 flex items-center gap-1 bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/10 cursor-pointer"
                        >
                          🔗 {animal.motherTag}
                        </button>
                      ) : (
                        <span className="text-slate-500 font-mono italic">None recorded</span>
                      )}
                    </div>

                    {/* Offspring referencers list */}
                    <div className="flex items-start justify-between text-[11px]" id="offsprings-link-row">
                      <span className="text-slate-500 font-bold uppercase tracking-wide mt-1 shrink-0">Offspring Tags ({animal.offspringTags?.length || 0}):</span>
                      {animal.offspringTags && animal.offspringTags.length > 0 ? (
                        <div className="flex flex-wrap gap-1 justify-end max-w-[65%]">
                          {animal.offspringTags.map((tag) => (
                            <button
                              key={tag}
                              onClick={() => filterByTag(tag)}
                              id={`zoom-offspring-${tag}`}
                              className="font-mono text-emerald-400 hover:underline text-[10px] hover:text-emerald-300 bg-emerald-500/5 px-1.5 py-0.5 rounded border border-emerald-500/10 cursor-pointer"
                            >
                              🐣 {tag}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-500 font-mono italic text-[10px]">No registered calves</span>
                      )}
                    </div>
                  </div>

                  {/* Origin & Brand Marks Block */}
                  {(animal.brand || animal.from) && (
                    <div className="grid grid-cols-2 gap-2.5 bg-slate-950/20 p-2.5 rounded-xl border border-slate-850/60 text-[11px]" id="origin-brand-info-panel">
                      {animal.brand && (
                        <div>
                          <span className="text-slate-500 font-bold uppercase tracking-wider block text-[9px]">Brand Symbol:</span>
                          <span className="inline-block mt-1 px-2 py-0.5 bg-slate-800 text-emerald-400 font-bold font-mono rounded border border-slate-700">
                            🏷️ {animal.brand}
                          </span>
                        </div>
                      )}
                      {animal.from && (
                        <div>
                          <span className="text-slate-500 font-bold uppercase tracking-wider block text-[9px]">Acquired From:</span>
                          <span className="text-slate-300 font-semibold block truncate mt-1" title={animal.from}>
                            📍 {animal.from}
                          </span>
                        </div>
                      )}
                    </div>
                  )}


                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Cattle Bottom Form Drawer (Slide Over Simulation) */}
      <AnimatePresence>
        {isAddOpen && (
          <div className="fixed inset-0 z-50 flex justify-end" id="drawer-modal-layer">
            {/* Backdrop cover */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddOpen(false)}
              className="absolute inset-0 bg-black cursor-pointer"
            />

            {/* Main Form Drawer Content */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="relative w-full max-w-lg bg-[#0b0f19] h-full shadow-2xl border-l border-slate-800 flex flex-col text-slate-200 z-10"
              id="cattle-creation-drawer"
            >
              {/* Drawer Header */}
              <div className="p-6 border-b border-slate-850 flex items-center justify-between" id="drawer-header">
                <div>
                  <h3 className="text-lg font-bold text-white tracking-tight">
                    {editingAnimal ? `Edit Animal Profile : [${editingAnimal.tagNo}]` : 'Register New Cattle Member'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Provide credentials below to update the pasture registration database instantly.
                  </p>
                </div>
                <button
                  onClick={() => setIsAddOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-850 rounded-xl transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form container body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-5" id="drawer-scroll-body">
                {validationError && (
                  <div className="p-3 bg-rose-500/15 border border-rose-500/20 text-rose-400 text-xs rounded-xl font-medium" id="validation-errors-box">
                    🚨 {validationError}
                  </div>
                )}

                <form onSubmit={handleFormSubmit} className="space-y-5" id="cattle-submit-form">
                  {/* Picture Capture / Selection section (MUST support Take or Select) */}
                  <div className="space-y-2" id="form-media-uploader">
                    <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Animal Visual Picture (Take or Drag/Select)</label>
                    <div className="flex flex-col gap-4">
                      {/* Interactive Drag & Drop Area */}
                      <div
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`border-2 border-dashed rounded-xl p-6 text-center transition-all flex flex-col items-center justify-center relative bg-slate-950/45 ${
                          isDragging ? 'border-emerald-500 bg-emerald-500/5' : 'border-slate-800 hover:border-slate-705'
                        }`}
                        id="drag-and-drop-stage"
                      >
                        {formImageUrl ? (
                          <div className="relative group shrink-0" id="current-form-thumbnail">
                            <img 
                              src={formImageUrl} 
                              alt="Uploading animal preview" 
                              className="w-40 h-28 object-cover rounded-xl border border-slate-800 shadow-md"
                            />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center gap-2">
                              <span className="text-[10px] text-emerald-400 font-bold">IMAGE PINNED</span>
                            </div>
                          </div>
                        ) : (
                          <Upload className="w-8 h-8 text-slate-600 mb-2" />
                        )}

                        <p className="text-xs text-slate-400 mt-2">
                          Drag and Drop animal photo here, or{' '}
                          <label className="text-emerald-400 underline cursor-pointer hover:text-emerald-300">
                            browse files
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleFileInput}
                              className="hidden"
                            />
                          </label>
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono mt-1">Supports PNG, JPG, or device snapshots stream</p>
                      </div>

                      {/* Video Stream Module */}
                      <div className="flex gap-2" id="camera-hardware-control-panel">
                        <button
                          type="button"
                          onClick={startCameraStream}
                          id="trigger-video-capture-btn"
                          className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border border-slate-800 transition-all cursor-pointer"
                        >
                          <Camera className="w-4 h-4 text-emerald-400" />
                          Take Snap with pasturage Camera
                        </button>
                      </div>

                      {/* Active video stream viewer overlay */}
                      {showCamera && (
                        <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3 relative shrink-0" id="video-stream-box">
                          <button 
                            type="button" 
                            onClick={stopCameraStream} 
                            className="absolute top-2 right-2 text-slate-400 hover:text-white p-1 rounded-full hover:bg-slate-900 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          
                          <video ref={videoRef} className="w-full aspect-video rounded-lg object-cover bg-black transform -scale-x-100" />
                          <canvas ref={canvasRef} className="hidden" />

                          {videoError && (
                            <div className="text-[10px] text-amber-400 font-medium">
                              ⚠ {videoError}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={capturePhoto}
                            id="trigger-snapshot-shutter-btn"
                            className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                          >
                            {videoError ? 'Simulate Random Animal Generation' : 'Capture Snapshot'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Fields Group */}
                  <div className="space-y-4" id="form-core-fields-block">
                    {/* Name */}
                    <div>
                      <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Animal Name / Pen Label</label>
                      <input
                        type="text"
                        placeholder="e.g. Bessie, Daisy Star"
                        required
                        id="form-input-name"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-medium"
                      />
                    </div>

                    {/* Tag No + Type Grid */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* Tag Number */}
                      <div>
                        <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Tag Number Code (Unique)</label>
                        <input
                          type="text"
                          placeholder="e.g. GV-0129"
                          required
                          id="form-input-tagNo"
                          value={formTagNo}
                          onChange={(e) => setFormTagNo(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs font-mono text-emerald-400 uppercase tracking-widest focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      {/* Type of cattle selector */}
                      <div>
                        <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Cattle Class Type</label>
                        <select
                          value={formType}
                          id="form-input-type"
                          onChange={(e) => setFormType(e.target.value as CattleType)}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-855 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-emerald-500 cursor-pointer"
                        >
                          <option value="Cow">Cow (Adult Female) 🥛</option>
                          <option value="Bull">Bull (Breeding Sire) 🐂</option>
                          <option value="Heifer">Heifer (Young Female) 🌾</option>
                          <option value="Calf">Calf (Babe Nursery) 🍼</option>
                          <option value="Steer">Steer (Castrated Male) 🥩</option>
                        </select>
                      </div>
                    </div>

                    {/* Date Of Birth + Color coat */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* DOB */}
                      <div>
                        <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Date of Birth (DOB)</label>
                        <input
                          type="date"
                          required
                          id="form-input-dob"
                          value={formDob}
                          onChange={(e) => setFormDob(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs font-mono text-slate-300 focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      {/* Coat color */}
                      <div>
                        <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Coat Coloring / Breed Marker</label>
                        <input
                          type="text"
                          placeholder="e.g. Red Sussex, Black Star Guernsey"
                          id="form-input-color"
                          value={formColor}
                          onChange={(e) => setFormColor(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-medium"
                        />
                      </div>
                    </div>

                    {/* Pedigree Mother Tag Linker */}
                    <div>
                      <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                        Maternal Mother Tag No (Linked automatically)
                      </label>
                      <select
                        value={formMotherTag}
                        id="form-input-motherTag"
                        onChange={(e) => setFormMotherTag(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-emerald-500 cursor-pointer font-mono"
                      >
                        <option value="">-- No maternal link (unlinked sire context) --</option>
                        {cattle
                          .filter(c => c.type === 'Cow' && (!editingAnimal || c.id !== editingAnimal.id))
                          .map(cow => (
                            <option key={cow.id} value={cow.tagNo}>
                              {cow.tagNo} - {cow.name} ({cow.color})
                            </option>
                          ))
                        }
                      </select>
                      <span className="text-[10px] text-slate-500 font-medium mt-1.5 block">
                        💡 Selecting a mother links this offspring to her pedigree list instantly on submit.
                      </span>
                    </div>

                    {/* Health Status & Treatment options */}
                    <div>
                      <label className="text-xs text-slate-450 font-bold uppercase tracking-wider block mb-1.5">Herd Active Health Status</label>
                      <select
                        value={formHealth}
                        id="form-input-health"
                        onChange={(e) => setFormHealth(e.target.value as HealthStatus)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-emerald-500 cursor-pointer"
                      >
                        <option value="Healthy">Healthy (Optimal Condition) 👍</option>
                        <option value="Sick">Sick (Requires veterinary attention) 🚨</option>
                        <option value="In Treatment">In Treatment (Quarantined / Weekly medications) 🧪</option>
                        <option value="Pregnancy Check">Pregnancy Check (Gestation confirmed) 🐣</option>
                        <option value="Isolated">Isolated (Pasture safety separation) 🧼</option>
                      </select>
                    </div>

                    {/* Brand marking and origin fields grid */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* Brand field */}
                      <div>
                        <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Brand / Mark Symbol</label>
                        <input
                          type="text"
                          placeholder="e.g. GV7, Heart, Cross"
                          id="form-input-brand"
                          value={formBrand}
                          onChange={(e) => setFormBrand(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-medium"
                        />
                      </div>

                      {/* Purchased/Birth From (Acquired from) */}
                      <div>
                        <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Acquisition / Source From</label>
                        <input
                          type="text"
                          placeholder="e.g. Homebred, Auction, Co-op"
                          id="form-input-from"
                          value={formFrom}
                          onChange={(e) => setFormFrom(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-medium"
                        />
                      </div>
                    </div>

                    {/* Breeding Records Notes */}
                    <div>
                      <label className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                        Breeding records & Veterinary logs / notes
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Log detailed genetic characteristics, vaccination dates, lactation yields, temperaments or feed specifications here..."
                        id="form-input-notes"
                        value={formNotes}
                        onChange={(e) => setFormNotes(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-medium resize-none"
                      />
                    </div>
                  </div>

                  {/* Submit Button Trigger Panel */}
                  <div className="pt-4 border-t border-slate-855 flex items-center gap-3" id="drawer-action-strip">
                    <button
                      type="button"
                      onClick={() => setIsAddOpen(false)}
                      className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-850 text-slate-350 hover:text-white rounded-xl text-xs font-bold border border-slate-800 transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      id="save-cattle-submit-btn"
                      className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg border border-emerald-500/10 transition-all cursor-pointer"
                    >
                      {editingAnimal ? 'Overwrite Changes' : 'Register Livestock'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
