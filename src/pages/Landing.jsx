import React from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/Button';
import GlassCard from '../components/GlassCard';
import { Shield, Users, Receipt, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="relative min-height-screen flex flex-col justify-between max-w-5xl mx-auto px-4 py-8 overflow-hidden">
      {/* Decorative Blur Blobs */}
      <div className="absolute top-1/4 left-10 w-72 h-72 rounded-full bg-indigo-500/10 blur-3xl animate-blob -z-10" />
      <div className="absolute bottom-1/4 right-10 w-80 h-80 rounded-full bg-indigo-600/10 blur-3xl animate-blob -z-10" style={{ animationDelay: '3s' }} />

      {/* Hero Section */}
      <header className="text-center py-20 max-w-3xl mx-auto flex flex-col items-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-6 animate-pulse">
          <span>Introducing Split Pay</span>
        </div>
        
        <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-tight text-white mb-6">
          Split expenses without sharing{' '}
          <span className="bg-gradient-to-r from-indigo-400 to-indigo-300 bg-clip-text text-transparent">
            phone numbers
          </span>
        </h1>
        
        <p className="text-lg text-gray-400 max-w-xl mb-10 leading-relaxed">
          Create groups, add members, log expenses, and settle debts instantly using unique, secure public Split Pay IDs. Keep your personal contact information private.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <Link to={user ? '/dashboard' : '/auth'} className="w-full sm:w-auto">
            <Button variant="primary" className="w-full sm:w-auto gap-2 group py-4 px-8 text-base">
              <span>{user ? 'Go to Dashboard' : 'Get Started'}</span>
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
          <a href="#features" className="w-full sm:w-auto">
            <Button variant="glass" className="w-full sm:w-auto py-4 px-8 text-base text-gray-300">
              Learn More
            </Button>
          </a>
        </div>
      </header>

      {/* Feature Section */}
      <section id="features" className="py-16 border-t border-white/5">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
            A Better Way to Share Expenses
          </h2>
          <p className="text-gray-400 max-w-md mx-auto text-sm leading-relaxed">
            Split Pay provides all the core functionalities of Splitwise with none of the privacy compromises.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <GlassCard className="flex flex-col gap-4 items-start text-left">
            <div className="p-3.5 rounded-xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 shadow-inner">
              <Shield size={24} />
            </div>
            <h3 className="text-lg font-bold text-white mt-2">Privacy First</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              No phone numbers. No contact sync. Share your unique Split Pay ID (like <code className="text-xs text-indigo-300 font-bold bg-indigo-500/10 px-1 py-0.5 rounded font-mono">SPL-8F4K2Q</code>) to connect safely with friends.
            </p>
          </GlassCard>

          {/* Card 2 */}
          <GlassCard className="flex flex-col gap-4 items-start text-left">
            <div className="p-3.5 rounded-xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 shadow-inner">
              <Users size={24} />
            </div>
            <h3 className="text-lg font-bold text-white mt-2">Simple Group Splitting</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Organize trips, rent, dining, or events into groups. Add members instantly, set payments, and split bills equally with just a few clicks.
            </p>
          </GlassCard>

          {/* Card 3 */}
          <GlassCard className="flex flex-col gap-4 items-start text-left">
            <div className="p-3.5 rounded-xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 shadow-inner">
              <Receipt size={24} />
            </div>
            <h3 className="text-lg font-bold text-white mt-2">Receipt Tracking</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Attach receipts to your expenses directly using Supabase Storage. Avoid disputes by keeping proof of purchases easily accessible.
            </p>
          </GlassCard>
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center py-8 border-t border-white/5 text-xs text-gray-500 mt-16">
        <p>&copy; {new Date().getFullYear()} Split Pay. All rights reserved.</p>
        <p className="mt-1">Built with React, Tailwind CSS, and Supabase.</p>
      </footer>
    </div>
  );
}
