import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/GlassCard';
import Input from '../components/Input';
import Button from '../components/Button';
import { AlertCircle, LogIn, UserPlus } from 'lucide-react';

export default function Auth() {
  const { user, signIn, signUp, loading } = useAuth();
  const navigate = useNavigate();

  const [isLogin, setIsLogin] = useState(true);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [errorMsg, setErrorMsg] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setActionLoading(true);

    try {
      if (isLogin) {
        await signIn(email, password);
      } else {
        if (!fullName.trim()) {
          throw new Error('Please enter your full name');
        }
        await signUp(email, password, fullName.trim());
      }
      navigate('/dashboard');
    } catch (err) {
      console.error('Auth error:', err);
      setErrorMsg(err.message || 'An error occurred during authentication');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="relative min-height-[80vh] flex items-center justify-center max-w-md mx-auto px-4 py-12">
      {/* Decorative Glow Blob */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl -z-10" />

      <GlassCard hoverEffect={false} className="w-full relative">
        {/* Toggle tabs */}
        <div className="flex border-b border-white/5 mb-6">
          <button
            onClick={() => {
              setIsLogin(true);
              setErrorMsg('');
            }}
            className={`flex-1 pb-3 text-sm font-bold border-b-2 transition-all flex items-center justify-center gap-1.5 ${
              isLogin
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <LogIn size={16} />
            <span>Login</span>
          </button>
          <button
            onClick={() => {
              setIsLogin(false);
              setErrorMsg('');
            }}
            className={`flex-1 pb-3 text-sm font-bold border-b-2 transition-all flex items-center justify-center gap-1.5 ${
              !isLogin
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <UserPlus size={16} />
            <span>Sign Up</span>
          </button>
        </div>

        <h3 className="text-xl font-bold text-white mb-2 text-center">
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h3>
        <p className="text-xs text-gray-400 text-center mb-6">
          {isLogin
            ? 'Access your Split Pay dashboard and settle bills.'
            : 'Get a unique Split Pay ID to share bills privately.'}
        </p>

        {/* Error Alert Box */}
        {errorMsg && (
          <div className="flex items-start gap-2 p-3.5 mb-6 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span className="leading-normal">{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {!isLogin && (
            <Input
              label="Full Name"
              type="text"
              placeholder="e.g. Dinesh Kumar"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required={!isLogin}
            />
          )}

          <Input
            label="Email Address"
            type="email"
            placeholder="e.g. dinesh@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            label="Password"
            type="password"
            placeholder={isLogin ? '••••••••' : 'Minimum 6 characters'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />

          <Button
            type="submit"
            variant="primary"
            loading={actionLoading}
            className="w-full mt-2 py-3.5"
          >
            {isLogin ? 'Sign In' : 'Create Account'}
          </Button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-6">
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setErrorMsg('');
            }}
            className="text-indigo-400 hover:underline font-bold"
          >
            {isLogin ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </GlassCard>
    </div>
  );
}
