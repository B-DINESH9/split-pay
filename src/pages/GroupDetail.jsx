import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { calculateGroupBalances, formatRupee } from '../utils/helpers';
import GlassCard from '../components/GlassCard';
import Input from '../components/Input';
import Button from '../components/Button';
import ExpenseItem from '../components/ExpenseItem';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import {
  ArrowLeft,
  Users,
  UserPlus,
  Receipt,
  PlusCircle,
  TrendingDown,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Coins
} from 'lucide-react';

export default function GroupDetail() {
  const { groupId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loadingData, setLoadingData] = useState(true);
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [splits, setSplits] = useState([]);

  // Settlement details
  const [memberStats, setMemberStats] = useState([]);
  const [settlementList, setSettlementList] = useState([]);

  // Add member form state
  const [splitIdInput, setSplitIdInput] = useState('');
  const [addMemberLoading, setAddMemberLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchGroupDetails = async () => {
    if (!user || !groupId) return;
    setLoadingData(true);

    try {
      // 1. Fetch group general info
      const { data: groupData, error: groupErr } = await supabase
        .from('groups')
        .select('*')
        .eq('id', groupId)
        .maybeSingle();

      if (groupErr) throw groupErr;
      if (!groupData) {
        navigate('/groups');
        return;
      }
      setGroup(groupData);

      // 2. Fetch group members (join with profiles)
      const { data: memberRecords, error: memberErr } = await supabase
        .from('group_members')
        .select('user_id, profiles(id, full_name, split_id)')
        .eq('group_id', groupId);

      if (memberErr) throw memberErr;

      const profileList = memberRecords
        ?.map((r) => r.profiles)
        ?.filter(Boolean) || [];
      
      setMembers(profileList);

      // 3. Fetch expenses
      const { data: expenseRecords, error: expenseErr } = await supabase
        .from('expenses')
        .select('*, profiles(full_name)')
        .eq('group_id', groupId)
        .order('created_at', { ascending: false });

      if (expenseErr) throw expenseErr;
      setExpenses(expenseRecords || []);

      // 4. Fetch splits for this group's expenses
      let splitRecords = [];
      if (expenseRecords && expenseRecords.length > 0) {
        const expenseIds = expenseRecords.map((e) => e.id);
        const { data: sRecords, error: splitsErr } = await supabase
          .from('expense_splits')
          .select('*')
          .in('expense_id', expenseIds);
        
        if (splitsErr) throw splitsErr;
        splitRecords = sRecords || [];
      }
      setSplits(splitRecords);

      // 5. Calculate balances & settlements
      const { memberBalances, settlements } = calculateGroupBalances(
        profileList,
        expenseRecords || [],
        splitRecords
      );

      setMemberStats(memberBalances);
      setSettlementList(settlements);
    } catch (err) {
      console.error('Error fetching group details:', err);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchGroupDetails();
  }, [groupId, user]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const targetSplitId = splitIdInput.trim().toUpperCase();
    if (!targetSplitId) return;

    setAddMemberLoading(true);

    try {
      // 1. Search profile by Split ID
      const { data: targetProfile, error: searchErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('split_id', targetSplitId)
        .maybeSingle();

      if (searchErr) throw searchErr;

      if (!targetProfile) {
        throw new Error(`No user found with Split Pay ID: ${targetSplitId}`);
      }

      // 2. Check if already a group member
      const isAlreadyMember = members.some((m) => m.id === targetProfile.id);
      if (isAlreadyMember) {
        throw new Error(`${targetProfile.full_name} is already a member of this group`);
      }

      // 3. Insert into group_members
      const { error: insertErr } = await supabase
        .from('group_members')
        .insert({
          group_id: groupId,
          user_id: targetProfile.id,
        });

      if (insertErr) throw insertErr;

      setSuccessMsg(`Added ${targetProfile.full_name} to the group!`);
      setSplitIdInput('');
      fetchGroupDetails();
    } catch (err) {
      console.error('Error adding member to group:', err);
      setErrorMsg(err.message || 'Failed to add group member');
    } finally {
      setAddMemberLoading(false);
    }
  };

  const handleSettleUp = async (settle) => {
    if (!window.confirm(`Record a settlement of ₹${settle.amount} from ${settle.fromName} to ${settle.toName}?`)) return;

    try {
      const { data: newExpense, error: expErr } = await supabase
        .from('expenses')
        .insert({
          group_id: groupId,
          title: `Settlement: ${settle.fromName} paid ${settle.toName}`,
          amount: settle.amount,
          paid_by: settle.fromId,
        })
        .select()
        .single();

      if (expErr) throw expErr;

      const { error: splitsErr } = await supabase
        .from('expense_splits')
        .insert({
          expense_id: newExpense.id,
          user_id: settle.toId,
          amount: settle.amount,
        });

      if (splitsErr) throw splitsErr;
      
      fetchGroupDetails();
    } catch (err) {
      console.error('Error settling up:', err);
      alert('Failed to record settlement: ' + err.message);
    }
  };

  if (loadingData) return <Loading type="fullscreen" />;

  const currentUserNet = memberStats.find((s) => s.id === user.id)?.net || 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 flex flex-col gap-6">
      {/* Navigation & Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-white/5 pb-4">
        <div className="flex items-center gap-3">
          <Link
            to="/groups"
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-all"
            title="Back to Groups"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-white leading-tight">
              {group?.name}
            </h2>
            <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
              <Users size={12} />
              <span>{members.length} members</span>
            </p>
          </div>
        </div>

        <Link to={`/add-expense?groupId=${groupId}`}>
          <Button variant="primary" className="flex items-center justify-center gap-2 py-3 px-5 text-sm">
            <PlusCircle size={16} />
            <span>Add Expense</span>
          </Button>
        </Link>
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Side: Members, Add Member, Settlements */}
        <div className="lg:col-span-1 flex flex-col gap-6 w-full">
          {/* Add Member Card */}
          <GlassCard hoverEffect={false}>
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <UserPlus size={16} className="text-indigo-400" />
              <span>Add Member by Split Pay ID</span>
            </h3>

            {errorMsg && (
              <div className="flex items-start gap-2 p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2 p-3 mb-4 rounded-xl bg-green-500/10 border border-green-500/25 text-green-400 text-xs font-semibold">
                <CheckCircle size={14} className="shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleAddMember} className="flex gap-2">
              <div className="flex-1">
                <Input
                  type="text"
                  placeholder="e.g. SPL-8F4K2Q"
                  value={splitIdInput}
                  onChange={(e) => setSplitIdInput(e.target.value)}
                  required
                  className="!gap-0"
                />
              </div>
              <Button type="submit" loading={addMemberLoading} className="py-2.5 px-4 h-[46px] shrink-0">
                <span>Add</span>
              </Button>
            </form>
          </GlassCard>

          {/* Members List Balance Summary */}
          <GlassCard hoverEffect={false}>
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2 border-b border-white/5 pb-2">
              <Users size={16} className="text-indigo-400" />
              <span>Member Balances</span>
            </h3>
            
            <div className="flex flex-col gap-3.5">
              {memberStats.map((mb) => {
                const isOwed = mb.net > 0.01;
                const isOwer = mb.net < -0.01;
                const isMe = mb.id === user.id;

                let balanceColor = 'text-gray-400';
                let balanceSymbol = '';
                
                if (isOwed) {
                  balanceColor = 'text-green-400';
                  balanceSymbol = '+';
                } else if (isOwer) {
                  balanceColor = 'text-red-400';
                  balanceSymbol = '-';
                }

                return (
                  <div key={mb.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-white">
                        {mb.name} {isMe && <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded ml-1 font-semibold uppercase">You</span>}
                      </p>
                      <p className="text-[10px] font-mono text-gray-500 mt-0.5">{mb.splitId}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-black ${balanceColor}`}>
                        {balanceSymbol}{formatRupee(Math.abs(mb.net))}
                      </p>
                      <p className="text-[10px] text-gray-500 mt-0.5">
                        paid {formatRupee(mb.paid)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>

          {/* Settlements Queue Card */}
          <GlassCard hoverEffect={false}>
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2 border-b border-white/5 pb-2">
              <Coins size={16} className="text-indigo-400" />
              <span>Settlement Summary</span>
            </h3>

            {settlementList.length === 0 ? (
              <div className="text-center py-6 text-gray-500 text-xs">
                All settled! Everyone is perfectly balanced.
              </div>
            ) : (
              <ul className="flex flex-col gap-3.5">
                {settlementList.map((settle, idx) => {
                  const isFromMe = settle.fromId === user.id;
                  const isToMe = settle.toId === user.id;
                  
                  return (
                    <li
                      key={idx}
                      className={`text-xs p-3 rounded-xl border flex flex-col gap-1.5 ${
                        isFromMe
                          ? 'bg-red-500/[0.03] border-red-500/10 text-red-300'
                          : isToMe
                          ? 'bg-green-500/[0.03] border-green-500/10 text-green-300'
                          : 'bg-white/[0.01] border-white/5 text-gray-300'
                      }`}
                    >
                      <div className="leading-relaxed">
                        <span className="font-bold">{settle.fromName}</span>
                        <span> owes </span>
                        <span className="font-bold">{settle.toName}</span>
                        <span>:</span>
                      </div>
                      <div className="flex justify-between items-baseline mt-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-white">
                            {formatRupee(settle.amount)}
                          </span>
                          {(isFromMe || isToMe) && (
                            <span className="text-[9px] bg-white/5 px-2 py-0.5 rounded-full text-indigo-300 font-bold uppercase tracking-wider">
                              {isFromMe ? 'You pay' : 'You receive'}
                            </span>
                          )}
                        </div>
                        {(isFromMe || isToMe) && (
                          <button
                            onClick={() => handleSettleUp(settle)}
                            className="bg-indigo-500 hover:bg-indigo-600 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg transition-colors focus:outline-none"
                          >
                            Settle Up
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </GlassCard>
        </div>

        {/* Right Side: Expenses Feed */}
        <div className="lg:col-span-2 w-full">
          <GlassCard hoverEffect={false} className="w-full">
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2 border-b border-white/5 pb-3">
              <Receipt size={20} className="text-indigo-400" />
              <span>Group Expenses</span>
            </h3>

            {expenses.length === 0 ? (
              <EmptyState
                title="No Expenses Logged"
                description="There are no expenses in this group yet. Click the 'Add Expense' button above to register the first purchase."
                icon={Receipt}
              />
            ) : (
              <div className="flex flex-col gap-3">
                {expenses.map((exp) => {
                  // Find current user's split amount for this expense
                  const userSplit = splits.find(
                    (s) => s.expense_id === exp.id && s.user_id === user.id
                  );
                  return (
                    <ExpenseItem
                      key={exp.id}
                      title={exp.title}
                      amount={exp.amount}
                      paidBy={exp.profiles?.full_name || 'Someone'}
                      paidById={exp.paid_by}
                      currentUserId={user.id}
                      createdAt={exp.created_at}
                      receiptUrl={exp.receipt_url}
                      currentUserShare={userSplit ? userSplit.amount : 0}
                    />
                  );
                })}
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
