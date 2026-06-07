import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import GlassCard from '../components/GlassCard';
import Input from '../components/Input';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import { Users, UserPlus, Search, CheckCircle, AlertCircle, Plus } from 'lucide-react';

export default function Friends() {
  const { user } = useAuth();
  
  const [splitIdInput, setSplitIdInput] = useState('');
  const [friends, setFriends] = useState([]);
  const [otherUsers, setOtherUsers] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [btnLoading, setBtnLoading] = useState(false);
  
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchFriendsAndUsers = async () => {
    if (!user) return;
    setLoadingFriends(true);

    try {
      // 1. Fetch current friendships
      const { data: friendshipRecords, error: friendshipErr } = await supabase
        .from('friendships')
        .select('friend_id')
        .eq('user_id', user.id);

      if (friendshipErr) throw friendshipErr;

      const friendIds = friendshipRecords?.map((r) => r.friend_id) || [];

      // 2. Fetch profiles of friends
      let friendsList = [];
      if (friendIds.length > 0) {
        const { data: profiles, error: profilesErr } = await supabase
          .from('profiles')
          .select('*')
          .in('id', friendIds);
        
        if (profilesErr) throw profilesErr;
        friendsList = profiles || [];
      }
      setFriends(friendsList);

      // 3. Fetch all other profiles to suggest (excluding current user and existing friends)
      const { data: allProfiles, error: allProfilesErr } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', user.id);

      if (allProfilesErr) throw allProfilesErr;

      // Filter out profiles that are already friends
      const suggestions = (allProfiles || []).filter(
        (profile) => !friendIds.includes(profile.id)
      );
      setOtherUsers(suggestions);
    } catch (err) {
      console.error('Error fetching friends and users:', err);
    } finally {
      setLoadingFriends(false);
    }
  };

  useEffect(() => {
    fetchFriendsAndUsers();
  }, [user]);

  // Unified method to add a friend by profile object
  const executeAddFriend = async (friendProfile) => {
    setErrorMsg('');
    setSuccessMsg('');
    setBtnLoading(true);

    try {
      // Double check RLS or duplicate entries
      const { error: insertErr } = await supabase
        .from('friendships')
        .insert({
          user_id: user.id,
          friend_id: friendProfile.id,
        });

      if (insertErr) throw insertErr;

      setSuccessMsg(`Successfully added ${friendProfile.full_name} as a friend!`);
      setSplitIdInput('');
      fetchFriendsAndUsers();
    } catch (err) {
      console.error('Error adding friend:', err);
      setErrorMsg(err.message || 'Failed to add friend');
    } finally {
      setBtnLoading(false);
    }
  };

  const handleSearchAndAddFriend = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const targetInput = splitIdInput.trim();
    if (!targetInput) return;

    setBtnLoading(true);

    try {
      let targetProfile = null;

      // Look up by Split Pay ID or fall back to full name (ilike search)
      if (targetInput.toUpperCase().startsWith('SPL-') || targetInput.length === 10) {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('split_id', targetInput.toUpperCase())
          .maybeSingle();

        if (error) throw error;
        targetProfile = data;
      } else {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .ilike('full_name', targetInput)
          .limit(1)
          .maybeSingle();

        if (error) throw error;
        targetProfile = data;
      }

      if (!targetProfile) {
        throw new Error(`No user found matching: ${targetInput}`);
      }

      if (targetProfile.id === user.id) {
        throw new Error('You cannot add yourself as a friend');
      }

      // Check if already a friend
      const isAlreadyFriend = friends.some((f) => f.id === targetProfile.id);
      if (isAlreadyFriend) {
        throw new Error(`${targetProfile.full_name} is already your friend`);
      }

      await executeAddFriend(targetProfile);
    } catch (err) {
      console.error('Search add friend error:', err);
      setErrorMsg(err.message || 'Failed to add friend');
      setBtnLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-6 flex flex-col gap-6">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Users size={24} className="text-indigo-400" />
          <span>My Friends</span>
        </h2>
        <p className="text-xs text-gray-400 mt-1">
          Connect with other users on Split Pay to split group bills.
        </p>
      </div>

      {/* Add Friend Form */}
      <GlassCard hoverEffect={false}>
        <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <UserPlus size={18} className="text-indigo-400" />
          <span>Add Friend</span>
        </h3>

        {/* Notifications */}
        {errorMsg && (
          <div className="flex items-start gap-2 p-3.5 mb-4 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold font-medium">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 p-3.5 mb-4 rounded-xl bg-green-500/10 border border-green-500/25 text-green-400 text-xs font-semibold font-medium">
            <CheckCircle size={16} className="shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSearchAndAddFriend} className="flex gap-2">
          <div className="flex-1">
            <Input
              type="text"
              placeholder="Enter Split Pay ID (SPL-XXXXXX) or Full Name"
              value={splitIdInput}
              onChange={(e) => setSplitIdInput(e.target.value)}
              required
              className="!gap-0"
            />
          </div>
          <Button type="submit" loading={btnLoading} className="py-3 px-6 h-[46px] self-end shrink-0">
            <Search size={16} className="mr-1" />
            <span>Add</span>
          </Button>
        </form>
      </GlassCard>

      {/* Suggested Users / Other Users */}
      {otherUsers.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider mb-3 px-1">
            Suggested Friends (Registered Users)
          </h3>
          <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto border border-white/5 bg-black/20 rounded-2xl p-3">
            {otherUsers.map((profile) => (
              <div
                key={profile.id}
                className="flex items-center justify-between p-3 bg-white/[0.01] border border-white/5 rounded-xl hover:bg-white/[0.03] transition-all"
              >
                <div>
                  <h4 className="text-sm font-bold text-white leading-tight">
                    {profile.full_name}
                  </h4>
                  <code className="text-[9px] font-mono text-indigo-300 font-bold mt-1 inline-block">
                    {profile.split_id}
                  </code>
                </div>
                <Button
                  onClick={() => executeAddFriend(profile)}
                  loading={btnLoading}
                  variant="secondary"
                  className="py-1.5 px-3.5 h-[32px] text-xs font-bold gap-1 rounded-lg"
                >
                  <Plus size={12} />
                  <span>Add Friend</span>
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Friends List */}
      <div>
        <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider mb-3 px-1">
          Friends List ({friends.length})
        </h3>

        {loadingFriends ? (
          <Loading type="skeleton" count={2} />
        ) : friends.length === 0 ? (
          <EmptyState
            title="No Friends Yet"
            description="Add a friend by name or Split Pay ID above to start sharing bills."
            icon={Users}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {friends.map((friend) => (
              <GlassCard key={friend.id} hoverEffect={false} className="py-4 px-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white">{friend.full_name}</h4>
                    <code className="text-[10px] font-mono text-indigo-300 font-bold bg-indigo-500/5 border border-indigo-500/10 px-1.5 py-0.5 rounded mt-1.5 inline-block">
                      {friend.split_id}
                    </code>
                  </div>
                  <div className="text-[10px] bg-white/5 border border-white/5 px-2.5 py-1 rounded-full text-gray-400 font-semibold uppercase">
                    Connected
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
