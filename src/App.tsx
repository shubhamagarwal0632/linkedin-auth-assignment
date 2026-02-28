import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, setUser, setLoading, setError, logout } from './store';
import { Linkedin, LogOut, User, Mail, ShieldCheck, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import axios from 'axios';

export default function App() {
  const dispatch = useDispatch();
  const { user, loading, error } = useSelector((state: RootState) => state.user);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_SUCCESS') {
        const accessToken = event.data.accessToken;
        fetchLinkedInProfile(accessToken);
      } else if (event.data?.type === 'OAUTH_ERROR') {
        dispatch(setError(event.data.error || 'Authentication failed'));
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [dispatch]);

  const fetchLinkedInProfile = async (token: string) => {
    dispatch(setLoading(true));
    try {
      // Requirement 3: Fetch user details directly from LinkedIn APIs (via proxy to handle CORS)
      const response = await axios.get('/api/linkedin/userinfo', {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = response.data;
      const profile = {
        firstName: data.given_name,
        lastName: data.family_name,
        email: data.email,
        profilePicture: data.picture,
      };

      // Requirement 4: Send user details to backend via REST API
      await axios.post('/api/user/save', profile);

      // Requirement 6: Update Redux state
      dispatch(setUser(profile));
    } catch (err: any) {
      console.error('Error fetching profile:', err);
      dispatch(setError('Failed to fetch profile details'));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleLogin = async () => {
    dispatch(setLoading(true));
    dispatch(setError(null));
    try {
      const response = await axios.get('/api/auth/linkedin/url');
      const { url } = response.data;
      
      const width = 600;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      
      window.open(
        url,
        'linkedin_oauth',
        `width=${width},height=${height},left=${left},top=${top}`
      );
    } catch (err) {
      dispatch(setError('Could not initiate login'));
      dispatch(setLoading(false));
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F2EF] flex flex-col items-center justify-center p-4 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="bg-[#0A66C2] p-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-white">
              <Linkedin className="w-8 h-8 fill-current" />
              <h1 className="text-xl font-bold tracking-tight">LinkedIn Connect</h1>
            </div>
            {user && (
              <button 
                onClick={() => dispatch(logout())}
                className="text-white/80 hover:text-white transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="p-8">
            <AnimatePresence mode="wait">
              {!user ? (
                <motion.div
                  key="login"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-6 text-center"
                >
                  <div className="space-y-2">
                    <h2 className="text-2xl font-semibold text-gray-900">Welcome Back</h2>
                    <p className="text-gray-500 text-sm">Sign in to access your professional profile</p>
                  </div>

                  {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-100">
                      {error}
                    </div>
                  )}

                  <button
                    onClick={handleLogin}
                    disabled={loading}
                    className="w-full bg-[#0A66C2] hover:bg-[#004182] disabled:bg-gray-400 text-white font-semibold py-3 px-4 rounded-full transition-all flex items-center justify-center gap-3 shadow-md hover:shadow-lg active:scale-[0.98]"
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Linkedin className="w-5 h-5 fill-current" />
                        <span>Sign in with LinkedIn</span>
                      </>
                    )}
                  </button>

                  <p className="text-xs text-gray-400 px-4">
                    By signing in, you agree to our professional terms and privacy policy.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="profile"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="space-y-6"
                >
                  <div className="flex flex-col items-center">
                    <div className="relative">
                      <img
                        src={user.profilePicture || 'https://picsum.photos/seed/user/200'}
                        alt={`${user.firstName} ${user.lastName}`}
                        className="w-24 h-24 rounded-full border-4 border-white shadow-md object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute bottom-0 right-0 bg-green-500 w-5 h-5 rounded-full border-2 border-white" />
                    </div>
                    <div className="mt-4 text-center">
                      <h2 className="text-2xl font-bold text-gray-900">
                        {user.firstName} {user.lastName}
                      </h2>
                      <p className="text-[#0A66C2] font-medium text-sm">Verified Professional</p>
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-gray-100 pt-6">
                    <div className="flex items-center gap-3 text-gray-600">
                      <div className="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
                        <Mail className="w-5 h-5 text-gray-400" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Email Address</p>
                        <p className="text-sm font-medium text-gray-700">{user.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-gray-600">
                      <div className="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
                        <User className="w-5 h-5 text-gray-400" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Full Name</p>
                        <p className="text-sm font-medium text-gray-700">{user.firstName} {user.lastName}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-gray-600">
                      <div className="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
                        <ShieldCheck className="w-5 h-5 text-gray-400" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Account Status</p>
                        <p className="text-sm font-medium text-green-600">Active & Authenticated</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      onClick={() => dispatch(logout())}
                      className="w-full border border-gray-300 text-gray-600 font-semibold py-2 px-4 rounded-full hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            LinkedIn OAuth 2.0 Implementation • Manual Flow
          </p>
          <div className="flex justify-center gap-4 mt-2">
            <a href="#" className="text-xs text-[#0A66C2] hover:underline">Privacy</a>
            <a href="#" className="text-xs text-[#0A66C2] hover:underline">Terms</a>
            <a href="#" className="text-xs text-[#0A66C2] hover:underline">Help Center</a>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
