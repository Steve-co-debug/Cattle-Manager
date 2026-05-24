import { useState, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, User, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import { isFirebaseActive, auth } from '../lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider,
  updateProfile
} from 'firebase/auth';
import { Collaborator } from '../types';

interface AuthViewProps {
  onLoginSuccess: (user: Collaborator) => void;
}

export default function AuthView({ onLoginSuccess }: AuthViewProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [errorText, setErrorText] = useState('');
  const [infoText, setInfoText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Helper to validate email format
  const validateEmail = (val: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const handleManualAuth = async (e: FormEvent) => {
    e.preventDefault();
    setErrorText('');
    setInfoText('');

    if (!email || !password) {
      setErrorText('Please enter both your email address and password.');
      return;
    }
    if (!validateEmail(email)) {
      setErrorText('Please enter a valid email format (e.g. name@example.com).');
      return;
    }
    if (password.length < 6) {
      setErrorText('Password must be at least 6 characters long.');
      return;
    }
    if (isSignUp && !fullName.trim()) {
      setErrorText('Please enter your full name for registration.');
      return;
    }

    setIsLoading(true);

    if (isFirebaseActive && auth) {
      try {
        if (isSignUp) {
          // Firebase Manual Signup
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          if (userCredential.user) {
            await updateProfile(userCredential.user, {
              displayName: fullName.trim()
            });
            const collab: Collaborator = {
              id: userCredential.user.uid,
              email: userCredential.user.email || email,
              name: fullName.trim(),
              role: 'admin',
              farmId: 'farm-707',
              joinedAt: new Date().toISOString()
            };
            onLoginSuccess(collab);
          }
        } else {
          // Firebase Manual Signin
          const userCredential = await signInWithEmailAndPassword(auth, email, password);
          if (userCredential.user) {
            const collab: Collaborator = {
              id: userCredential.user.uid,
              email: userCredential.user.email || email,
              name: userCredential.user.displayName || email.split('@')[0],
              role: 'admin',
              farmId: 'farm-707',
              joinedAt: userCredential.user.metadata.creationTime || new Date().toISOString()
            };
            onLoginSuccess(collab);
          }
        }
      } catch (err: any) {
        console.error('Firebase Auth Exception:', err);
        let msg = err.message || 'An authentication error occurred.';
        
        if (err.code === 'auth/operation-not-allowed') {
          msg = 'Email/Password login is not enabled in this Firebase project yet.';
          setErrorText(msg);
          setInfoText('Would you like to sign in immediately using Fallback Offline Mode? Type any password and try Fallback Login below.');
        } else if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
          setErrorText('Invalid email or password credentials. Please double check.');
        } else if (err.code === 'auth/email-already-in-use') {
          setErrorText('This email is already registered. Try logging in instead!');
        } else {
          setErrorText(msg);
        }
      } finally {
        setIsLoading(false);
      }
    } else {
      // Local Fallback simulation (offline/no-config mode)
      setTimeout(() => {
        const fallbackCollab: Collaborator = {
          id: 'local-' + Math.random().toString(36).substring(2, 9),
          email: email.trim(),
          name: isSignUp ? fullName.trim() : email.split('@')[0],
          role: 'admin',
          farmId: 'farm-707',
          joinedAt: new Date().toISOString()
        };
        setIsLoading(false);
        onLoginSuccess(fallbackCollab);
      }, 800);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorText('');
    setInfoText('');
    setIsLoading(true);

    if (isFirebaseActive && auth) {
      try {
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        if (result.user) {
          const collab: Collaborator = {
            id: result.user.uid,
            email: result.user.email || "",
            name: result.user.displayName || "Google User",
            role: 'admin',
            farmId: 'farm-707',
            joinedAt: result.user.metadata.creationTime || new Date().toISOString()
          };
          onLoginSuccess(collab);
        }
      } catch (err: any) {
        console.error('Google Auth Popup Error:', err);
        setErrorText(err.message || 'Google Auth Popup closed or failed.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Offline mock fallback google signin
      setTimeout(() => {
        const mockGoogleCollab: Collaborator = {
          id: 'google-mock-1',
          email: 'caleb.google@example.com',
          name: 'Caleb Chidakwa (Simulated)',
          role: 'admin',
          farmId: 'farm-707',
          joinedAt: new Date().toISOString()
        };
        setIsLoading(false);
        onLoginSuccess(mockGoogleCollab);
      }, 700);
    }
  };

  // Skip / Fallback handler for demo purposes
  const handleOfflineLocalSignIn = () => {
    const demoCollab: Collaborator = {
      id: 'demo-guest',
      email: 'R2420402@students.uz.ac.zw',
      name: 'Caleb Chidakwa',
      role: 'admin',
      farmId: 'farm-707',
      joinedAt: new Date().toISOString()
    };
    onLoginSuccess(demoCollab);
  };

  return (
    <div className="min-h-screen bg-[#070b14] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden font-sans" id="auth-canvas">
      {/* Dynamic Background visual ornaments */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-500/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[55%] h-[55%] rounded-full bg-blue-500/5 blur-[120px] pointer-events-none" />

      {/* Main card panel container */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md bg-[#0f172a]/90 backdrop-blur-xl border border-slate-800/80 p-8 rounded-3xl shadow-2xl z-10"
        id="auth-card-block"
      >
        {/* Branding Logo & Pitch */}
        <div className="text-center mb-8" id="auth-branding">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 items-center justify-center text-3xl mb-4 select-none animate-pulse">
            🐄
          </div>
          <h2 className="text-2xl font-bold font-sans text-white tracking-tight">Cattle Manager</h2>
          <p className="text-xs text-slate-400 mt-1.5 font-medium">Herd registers, finance auditing & synchronization</p>
        </div>

        {/* Dynamic Alerts feedback */}
        <AnimatePresence mode="wait">
          {errorText && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-rose-500/10 border border-rose-500/25 px-4 py-3 rounded-xl flex items-start gap-2.5 text-xs text-rose-400 mb-5 overflow-hidden"
              id="auth-error-banner"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold block">Authentication issue</strong>
                <p className="text-rose-450 mt-0.5 leading-relaxed">{errorText}</p>
              </div>
            </motion.div>
          )}

          {infoText && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-amber-500/10 border border-amber-500/25 px-4 py-3 rounded-xl flex items-start gap-2.5 text-xs text-amber-400 mb-5 overflow-hidden"
              id="auth-info-banner"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-450" />
              <div>
                <strong className="font-semibold block">Google Cloud Info</strong>
                <p className="text-amber-300 mt-0.5 leading-relaxed">{infoText}</p>
                <button
                  type="button"
                  onClick={handleOfflineLocalSignIn}
                  className="mt-2 px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 rounded-md border border-amber-500/25 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                  id="auth-info-activate-fallback"
                >
                  Enter via Fallback
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input Manual Auth Form */}
        <form onSubmit={handleManualAuth} className="space-y-4" id="auth-manual-form">
          {isSignUp && (
            <div className="space-y-1.5" id="auth-field-name">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="e.g. Caleb Chidakwa"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-emerald-500/50 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition-all"
                  required
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5" id="auth-field-email">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="email"
                placeholder="R2420402@students.uz.ac.zw"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-900/60 border border-slate-800 focus:border-emerald-500/50 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition-all"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5" id="auth-field-password">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-sans">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="password"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-900/60 border border-slate-800 focus:border-emerald-500/50 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition-all"
                required
              />
            </div>
          </div>

          {/* Core Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 mt-2 bg-emerald-600 hover:bg-emerald-500 hover:shadow-emerald-950/20 hover:shadow-lg disabled:bg-emerald-800 disabled:opacity-50 text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer select-none"
            id="auth-submit-btn"
          >
            {isLoading ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>{isSignUp ? 'Create Farm Profile' : 'Access Farm Dashboard'}</span>
                <ArrowRight className="w-4 h-4 text-emerald-100" />
              </>
            )}
          </button>
        </form>

        {/* Separator Divider overlay */}
        <div className="flex items-center gap-4 my-6 text-xs text-slate-500" id="auth-divider">
          <div className="h-px bg-slate-800 flex-1" />
          <span>OR</span>
          <div className="h-px bg-slate-800 flex-1" />
        </div>

        {/* Alternate Social Auth & Fallbacks */}
        <div className="space-y-3" id="auth-oauth-block">
          {/* Google SSO Button */}
          <button
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 hover:border-slate-700 font-semibold text-xs rounded-xl flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-sm select-none"
            id="auth-google-btn"
          >
            {/* Custom Google Vector Logo */}
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            <span>Continue with Google</span>
          </button>
        </div>

        {/* Panel View toggle */}
        <div className="text-center mt-6" id="auth-view-toggle">
          <p className="text-xs text-slate-400">
            {isSignUp ? 'Already have a registered pasture?' : 'Setting up a new remote farm?'}
            <button
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrorText('');
                setInfoText('');
              }}
              className="text-emerald-400 hover:text-emerald-300 font-bold ml-1.5 transition-colors cursor-pointer"
              id="auth-toggle-mode-btn"
            >
              {isSignUp ? 'Log In Here' : 'Create Account Here'}
            </button>
          </p>
        </div>
      </motion.div>

      {/* Manual user helper tip footer */}
      <p className="text-[11px] text-slate-500 text-center font-mono mt-6 max-w-sm leading-relaxed" id="auth-sub-tips">
        Secured via Firebase Cloud Database Shielding. Multi-device sync handles seamlessly once authenticated.
      </p>
    </div>
  );
}
