import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { calculateGroupBalances } from '../utils/helpers';
import GlassCard from '../components/GlassCard';
import Input from '../components/Input';
import Button from '../components/Button';
import GroupCard from '../components/GroupCard';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import { FolderKanban, FolderPlus, AlertCircle, CheckCircle } from 'lucide-react';

export default function Groups() {
  const { user } = useAuth();
  
  const [groupNameInput, setGroupNameInput] = useState('');
  const [groups, setGroups] = useState([]);
  const [groupStats, setGroupStats] = useState({}); // groupId -> netBalance
  const [memberCounts, setMemberCounts] = useState({}); // groupId -> count
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [btnLoading, setBtnLoading] = useState(false);
  
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchGroups = async () => {
    if (!user) return;
    setLoadingGroups(true);

    try {
      // 1. Fetch group members where user is a member
      const { data: memberRecords, error: memberErr } = await supabase
        .from('group_members')
        .select('group_id, groups(*)')
        .eq('user_id', user.id);

      if (memberErr) throw memberErr;

      const groupList = memberRecords
        ?.map((r) => r.groups)
        ?.filter(Boolean) || [];

      setGroups(groupList);

      if (groupList.length === 0) {
        setLoadingGroups(false);
        return;
      }

      const groupIds = groupList.map((g) => g.id);

      // 2. Fetch members of these groups
      const { data: allMembers, error: membersErr } = await supabase
        .from('group_members')
        .select('group_id, user_id, profiles(id, full_name, split_id)')
        .in('group_id', groupIds);

      if (membersErr) throw membersErr;

      const membersByGroup = {};
      const counts = {};
      allMembers.forEach((m) => {
        const gid = m.group_id;
        const prof = m.profiles;
        if (!membersByGroup[gid]) membersByGroup[gid] = [];
        if (prof) {
          membersByGroup[gid].push(prof);
        }
        counts[gid] = (counts[gid] || 0) + 1;
      });
      setMemberCounts(counts);

      // 3. Fetch expenses in these groups
      const { data: expenses, error: expensesErr } = await supabase
        .from('expenses')
        .select('*')
        .in('group_id', groupIds);

      if (expensesErr) throw expensesErr;

      // 4. Fetch splits
      const expenseIds = expenses.map((e) => e.id);
      let splits = [];
      if (expenseIds.length > 0) {
        const { data: splitRecords, error: splitsErr } = await supabase
          .from('expense_splits')
          .select('*')
          .in('expense_id', expenseIds);
        
        if (splitsErr) throw splitsErr;
        splits = splitRecords || [];
      }

      // 5. Calculate net balance for each group
      const stats = {};
      groupList.forEach((g) => {
        const gMembers = membersByGroup[g.id] || [];
        const gExpenses = expenses.filter((e) => e.group_id === g.id);
        const gExpenseIds = gExpenses.map((e) => e.id);
        const gSplits = splits.filter((s) => gExpenseIds.includes(s.expense_id));

        const { memberBalances } = calculateGroupBalances(gMembers, gExpenses, gSplits);
        
        const userBalance = memberBalances.find((mb) => mb.id === user.id);
        stats[g.id] = userBalance ? userBalance.net : 0;
      });

      setGroupStats(stats);
    } catch (err) {
      console.error('Error fetching groups:', err);
    } finally {
      setLoadingGroups(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, [user]);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const groupName = groupNameInput.trim();
    if (!groupName) return;

    setBtnLoading(true);

    try {
      // 1. Insert new group
      const { data: newGroup, error: groupErr } = await supabase
        .from('groups')
        .insert({
          name: groupName,
          created_by: user.id,
        })
        .select()
        .single();

      if (groupErr) throw groupErr;

      // 2. Insert creator as group member
      const { error: memberErr } = await supabase
        .from('group_members')
        .insert({
          group_id: newGroup.id,
          user_id: user.id,
        });

      if (memberErr) throw memberErr;

      setSuccessMsg(`Group "${groupName}" created successfully!`);
      setGroupNameInput('');
      fetchGroups();
    } catch (err) {
      console.error('Error creating group:', err);
      setErrorMsg(err.message || 'Failed to create group');
    } finally {
      setBtnLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 flex flex-col md:flex-row gap-6 items-start">
      {/* Create Group Panel (Left / top) */}
      <GlassCard hoverEffect={false} className="w-full md:w-80 shrink-0">
        <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <FolderPlus size={18} className="text-indigo-400" />
          <span>Create New Group</span>
        </h3>

        {errorMsg && (
          <div className="flex items-start gap-2 p-3.5 mb-4 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 p-3.5 mb-4 rounded-xl bg-green-500/10 border border-green-500/25 text-green-400 text-xs font-semibold">
            <CheckCircle size={16} className="shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleCreateGroup} className="flex flex-col gap-4">
          <Input
            label="Group Name"
            type="text"
            placeholder="e.g. Goa Trip 🌴, Roomies 🏠"
            value={groupNameInput}
            onChange={(e) => setGroupNameInput(e.target.value)}
            required
          />
          <Button type="submit" loading={btnLoading} className="w-full">
            <span>Create Group</span>
          </Button>
        </form>
      </GlassCard>

      {/* Group List Panel (Right / bottom) */}
      <div className="flex-1 w-full">
        <h2 className="text-2xl font-bold text-white mb-1 flex items-center gap-2">
          <FolderKanban size={24} className="text-indigo-400" />
          <span>My Groups</span>
        </h2>
        <p className="text-xs text-gray-400 mb-6">
          Track shared bills and settlements across your active groups.
        </p>

        {loadingGroups ? (
          <Loading type="skeleton" count={3} />
        ) : groups.length === 0 ? (
          <EmptyState
            title="No Groups Found"
            description="You don't belong to any groups yet. Create a group on the left to start logging shared expenses."
            icon={FolderKanban}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {groups.map((g) => (
              <GroupCard
                key={g.id}
                id={g.id}
                name={g.name}
                memberCount={memberCounts[g.id] || 0}
                userNetBalance={groupStats[g.id] || 0}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
