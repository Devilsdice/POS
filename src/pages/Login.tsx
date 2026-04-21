import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSyncStore } from '../store/useSyncStore';
import { db } from '../lib/dexie';
import { supabase } from '../lib/supabase';
import { AlertCircle, Wifi, WifiOff } from 'lucide-react';

const Login = () => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { isOnline } = useSyncStore();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isOnline) {
        // Mocking a real login with users table
        const { data, error: supaError } = await supabase
          .from('users')
          .select('*')
          .eq('pin', pin)
          .single();

        if (supaError || !data) {
          throw new Error('Invalid PIN or not found');
        }

        // Cache for offline
        await db.users.put(data);
        localStorage.setItem('currentUser', JSON.stringify(data));
        navigate('/pos');
      } else {
        // Offline check
        const user = await db.users.where('pin').equals(pin).first();
        if (user) {
          localStorage.setItem('currentUser', JSON.stringify(user));
          navigate('/pos');
        } else {
          throw new Error('Invalid offline PIN');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors">
      <div className="w-full max-w-md p-8 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">POS Login</h1>
          {isOnline ? (
            <div className="flex items-center text-emerald-500 text-sm font-medium"><Wifi className="w-4 h-4 mr-1" /> Online</div>
          ) : (
            <div className="flex items-center text-amber-500 text-sm font-medium"><WifiOff className="w-4 h-4 mr-1" /> Offline Mode</div>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg flex items-center text-sm font-medium">
            <AlertCircle className="w-4 h-4 mr-2" />
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Enter PIN</label>
            <input
              type="password"
              className="w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-600 focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 outline-none transition-all"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="e.g. 1234"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-medium shadow-sm transition-colors focus:ring-2 focus:ring-blue-500 outline-none"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
