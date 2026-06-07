import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { calculateGroupBalances } from '../utils/helpers';
import BalanceCard from '../components/BalanceCard';
import GroupCard from '../components/GroupCard';
import ExpenseItem from '../components/ExpenseItem';
import Loading from '../components/Loading';
import EmptyState from '../components/EmptyState';
import Button from '../components/Button';
import { Link } from 'react-router-dom';
import { PlusCircle, Users, FolderPlus, ArrowRight, Receipt } from 'lucide-react';

export default function Dashboard() {
  const { user, profile } = useAuth();
  const [dataLoading, setDataLoading] = useState(true);
  
  const [groups, setGroups] = useState([]);
  const [groupStats, setGroupStats] = useState({}); // groupId -> netBalance
  const [memberCounts, setMemberCounts] = useState({}); // groupId -> count
  const [recentExpenses, setRecentExpenses] = useState([]);
  const [totals, setTotals] = useState({ owe: 0, owed: 0 });

  const fetchDashboardData = async () => {
    if (!user) return;
    setDataLoading(true);

    try {
      // 1. Fetch groups user belongs to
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
        setTotals({ owe: 0, owed: 0 });
        setRecentExpenses([]);
        setGroupStats({});
        setMemberCounts({});
        setDataLoading(false);
        return;
      }

      const groupIds = groupList.map((g) => g.id);

      // 2. Fetch all members of these groups
      const { data: allMembers, error: membersErr } = await supabase
        .from('group_members')
        .select('group_id, user_id, profiles(id, full_name, split_id)')
        .in('group_id', groupIds);

      if (membersErr) throw membersErr;

      // Group members by groupId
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

      // 3. Fetch all expenses in these groups
      const { data: expenses, error: expensesErr } = await supabase
        .from('expenses')
        .select('*, profiles(full_name)')
        .in('group_id', groupIds)
        .order('created_at', { ascending: false });

      if (expensesErr) throw expensesErr;

      // 4. Fetch splits for all expenses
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

      // 5. Calculate net balances for each group
      let totalOwe = 0;
      let totalOwed = 0;
      const stats = {};

      groupList.forEach((g) => {
        const gMembers = membersByGroup[g.id] || [];
        const gExpenses = expenses.filter((e) => e.group_id === g.id);
        const gExpenseIds = gExpenses.map((e) => e.id);
        const gSplits = splits.filter((s) => gExpenseIds.includes(s.expense_id));

        const { memberBalances } = calculateGroupBalances(gMembers, gExpenses, gSplits);
        
        // Find current user's balance in this group
        const userBalance = memberBalances.find((mb) => mb.id === user.id);
        const net = userBalance ? userBalance.net : 0;
        
        stats[g.id] = net;

        if (net > 0) {
          totalOwed += net;
        } else if (net < 0) {
          totalOwe += Math.abs(net);
        }
      });

      setGroupStats(stats);
      setTotals({ owe: totalOwe, owed: totalOwed });

      // 6. Map and slice recent expenses
      const formattedRecent = expenses.slice(0, 5).map((exp) => {
        const userSplit = splits.find((s) => s.expense_id === exp.id && s.user_id === user.id);
        return {
          ...exp,
          payerName: exp.profiles?.full_name || 'Someone',
          userShare: userSplit ? userSplit.amount : 0,
        };
      });

      setRecentExpenses(formattedRecent);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  if (dataLoading) return <Loading type="fullscreen" />;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 flex flex-col gap-8">
      {/* Balance Card Profile Summary */}
      <BalanceCard
        name={profile?.full_name || 'Loading...'}
        splitId={profile?.split_id || ''}
        owe={totals.owe}
        owed={totals.owed}
        groupCount={groups.length}
      />

      {/* Action shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Link to="/add-expense">
          <Button variant="primary" className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs sm:text-sm">
            <PlusCircle size={16} />
            <span>Add Expense</span>
          </Button>
        </Link>
        <Link to="/groups">
          <Button variant="secondary" className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs sm:text-sm">
            <FolderPlus size={16} />
            <span>New Group</span>
          </Button>
        </Link>
        <Link to="/friends">
          <Button variant="glass" className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs sm:text-sm">
            <Users size={16} />
            <span>Friends</span>
          </Button>
        </Link>
      </div>

      {/* Active Groups Section */}
      <section>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <span role="img" aria-label="groups">🌴</span> Active Groups
          </h3>
          {groups.length > 0 && (
            <Link to="/groups" className="text-indigo-400 hover:text-indigo-300 text-xs font-bold flex items-center gap-1">
              <span>View All</span>
              <ArrowRight size={12} />
            </Link>
          )}
        </div>

        {groups.length === 0 ? (
          <EmptyState
            title="No Active Groups"
            description="Create a group and invite your friends by Split Pay ID to start splitting expenses."
            icon={FolderPlus}
            actionLabel="Create Group"
            onAction={() => navigate('/groups')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {groups.slice(0, 4).map((g) => (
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
      </section>

      {/* Recent Expenses Feed */}
      <section>
        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <span role="img" aria-label="recent">💸</span> Recent Expenses
        </h3>

        {recentExpenses.length === 0 ? (
          <EmptyState
            title="No Expenses Recorded"
            description="You are all settled! Add an expense inside one of your groups to see it here."
            icon={Receipt}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {recentExpenses.map((exp) => (
              <ExpenseItem
                key={exp.id}
                title={exp.title}
                amount={exp.amount}
                paidBy={exp.payerName}
                paidById={exp.paid_by}
                currentUserId={user.id}
                createdAt={exp.created_at}
                receiptUrl={exp.receipt_url}
                currentUserShare={exp.userShare}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
