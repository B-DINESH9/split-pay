import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import GlassCard from '../components/GlassCard';
import Input from '../components/Input';
import Button from '../components/Button';
import Loading from '../components/Loading';
import { formatRupee } from '../utils/helpers';
import {
  PlusCircle,
  FileImage,
  AlertCircle,
  CheckCircle,
  ArrowLeft,
  Users,
  Percent,
  Coins
} from 'lucide-react';

export default function AddExpense() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryGroupId = searchParams.get('groupId');

  const [loadingData, setLoadingData] = useState(true);
  const [groups, setGroups] = useState([]);
  
  // Form State
  const [selectedGroupId, setSelectedGroupId] = useState(queryGroupId || '');
  const [groupMembers, setGroupMembers] = useState([]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [payerId, setPayerId] = useState('');
  const [splitWith, setSplitWith] = useState([]); // array of userIds
  const [receiptFile, setReceiptFile] = useState(null);
  
  // UI states
  const [btnLoading, setBtnLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // 1. Fetch user's active groups
  useEffect(() => {
    const fetchGroups = async () => {
      if (!user) return;
      try {
        const { data: memberRecords, error: memberErr } = await supabase
          .from('group_members')
          .select('group_id, groups(*)')
          .eq('user_id', user.id);

        if (memberErr) throw memberErr;

        const groupList = memberRecords
          ?.map((r) => r.groups)
          ?.filter(Boolean) || [];

        setGroups(groupList);
        
        // If a query parameter was provided, set it
        if (queryGroupId) {
          setSelectedGroupId(queryGroupId);
        } else if (groupList.length > 0) {
          setSelectedGroupId(groupList[0].id);
        }
      } catch (err) {
        console.error('Error fetching groups for form:', err);
      } finally {
        setLoadingData(false);
      }
    };

    fetchGroups();
  }, [user, queryGroupId]);

  // 2. Fetch group members when selected group changes
  useEffect(() => {
    const fetchMembers = async () => {
      if (!selectedGroupId) {
        setGroupMembers([]);
        setSplitWith([]);
        return;
      }

      try {
        const { data: records, error: memberErr } = await supabase
          .from('group_members')
          .select('user_id, profiles(id, full_name, split_id)')
          .eq('group_id', selectedGroupId);

        if (memberErr) throw memberErr;

        const profiles = records?.map((r) => r.profiles)?.filter(Boolean) || [];
        setGroupMembers(profiles);
        
        // By default, check all members to split with
        const memberIds = profiles.map((p) => p.id);
        setSplitWith(memberIds);
        
        // Default payer to current user if they are in the group, otherwise default to first member
        const hasMe = memberIds.includes(user.id);
        setPayerId(hasMe ? user.id : (memberIds[0] || ''));
      } catch (err) {
        console.error('Error fetching group members for form:', err);
      }
    };

    fetchMembers();
  }, [selectedGroupId, user]);

  // Handle checkboxes for splitting
  const handleToggleMemberSplit = (memberId) => {
    if (splitWith.includes(memberId)) {
      setSplitWith(splitWith.filter((id) => id !== memberId));
    } else {
      setSplitWith([...splitWith, memberId]);
    }
  };

  const handleToggleAllMembers = () => {
    if (splitWith.length === groupMembers.length) {
      setSplitWith([]); // deselect all
    } else {
      setSplitWith(groupMembers.map((m) => m.id)); // select all
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setReceiptFile(e.target.files[0]);
    }
  };

  const handleAddExpenseSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const parsedAmount = parseFloat(amount);
    if (!selectedGroupId) {
      setErrorMsg('Please select a group.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('Please enter an expense title.');
      return;
    }
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Please enter a valid amount greater than ₹0.');
      return;
    }
    if (!payerId) {
      setErrorMsg('Please select who paid the expense.');
      return;
    }
    if (splitWith.length === 0) {
      setErrorMsg('Please select at least one member to split the expense with.');
      return;
    }

    setBtnLoading(true);

    try {
      let receiptUrl = null;

      // 1. Optional Receipt Upload to Storage
      if (receiptFile) {
        try {
          const fileExt = receiptFile.name.split('.').pop();
          const uniqueId = Math.random().toString(36).substring(2, 8);
          const fileName = `${uniqueId}-${Date.now()}.${fileExt}`;
          const filePath = `${user.id}/${fileName}`;

          const { data: uploadData, error: uploadErr } = await supabase.storage
            .from('receipts')
            .upload(filePath, receiptFile, {
              cacheControl: '3600',
              upsert: false
            });

          if (uploadErr) {
            // Check if bucket doesn't exist or permissions error
            console.error('Storage Upload Error:', uploadErr);
            throw new Error(`Receipt upload failed: ${uploadErr.message}. Make sure the 'receipts' storage bucket exists in Supabase.`);
          }

          // Get Public URL
          const { data: urlData } = supabase.storage
            .from('receipts')
            .getPublicUrl(filePath);
          
          receiptUrl = urlData?.publicUrl || null;
        } catch (storageErr) {
          console.warn('Storage failed, prompting user context:', storageErr);
          // Let the user know the file failed but allow database insert if they agree
          const proceed = window.confirm(
            `Receipt upload failed:\n${storageErr.message}\n\nDo you want to log the expense without the receipt?`
          );
          if (!proceed) {
            setBtnLoading(false);
            return;
          }
        }
      }

      // 2. Insert expense
      const { data: newExpense, error: expErr } = await supabase
        .from('expenses')
        .insert({
          group_id: selectedGroupId,
          title: title.trim(),
          amount: parsedAmount,
          paid_by: payerId,
          receipt_url: receiptUrl,
        })
        .select()
        .single();

      if (expErr) throw expErr;

      // 3. Calculate equal splits
      const splitAmount = parsedAmount / splitWith.length;
      
      // Construct split rows
      const splitRows = splitWith.map((userId) => ({
        expense_id: newExpense.id,
        user_id: userId,
        amount: splitAmount,
      }));

      // 4. Insert splits in batch
      const { error: splitsErr } = await supabase
        .from('expense_splits')
        .insert(splitRows);

      if (splitsErr) throw splitsErr;

      setSuccessMsg('Expense logged successfully!');
      setTitle('');
      setAmount('');
      setReceiptFile(null);
      
      // Redirect back to group detail after 1.5 seconds
      setTimeout(() => {
        navigate(`/groups/${selectedGroupId}`);
      }, 1500);
    } catch (err) {
      console.error('Error logging expense:', err);
      setErrorMsg(err.message || 'Failed to log expense');
    } finally {
      setBtnLoading(false);
    }
  };

  if (loadingData) return <Loading type="fullscreen" />;

  const splitAmountPreview = amount && splitWith.length > 0
    ? parseFloat(amount) / splitWith.length
    : 0;

  return (
    <div className="max-w-xl mx-auto px-4 py-6 flex flex-col gap-6">
      {/* Title */}
      <div className="flex items-center gap-3">
        <Link
          to={selectedGroupId ? `/groups/${selectedGroupId}` : '/dashboard'}
          className="p-2 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-all"
        >
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <PlusCircle size={24} className="text-indigo-400" />
            <span>Add Expense</span>
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Log bills and split equally with group members.
          </p>
        </div>
      </div>

      <GlassCard hoverEffect={false}>
        {errorMsg && (
          <div className="flex items-start gap-2 p-3.5 mb-5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 p-3.5 mb-5 rounded-xl bg-green-500/10 border border-green-500/25 text-green-400 text-xs font-semibold">
            <CheckCircle size={16} className="shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleAddExpenseSubmit} className="flex flex-col gap-5">
          {/* Select Group */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-300 tracking-wide uppercase px-0.5">
              Select Group
            </label>
            {groups.length === 0 ? (
              <div className="text-sm text-yellow-400 bg-yellow-500/10 border border-yellow-500/25 p-3 rounded-xl">
                You must join or create a group first to add expenses. <Link to="/groups" className="underline font-bold">Manage Groups</Link>
              </div>
            ) : (
              <select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="glass-input w-full px-4 py-3 rounded-xl text-sm transition-all focus:outline-none"
                required
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id} className="bg-darkBg text-white">
                    {g.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Title and Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Expense Title"
              type="text"
              placeholder="e.g. Dinner, Cab fare"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Input
              label="Amount (₹)"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          {/* Paid By */}
          {groupMembers.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300 tracking-wide uppercase px-0.5">
                Paid By
              </label>
              <select
                value={payerId}
                onChange={(e) => setPayerId(e.target.value)}
                className="glass-input w-full px-4 py-3 rounded-xl text-sm transition-all focus:outline-none"
                required
              >
                {groupMembers.map((m) => (
                  <option key={m.id} value={m.id} className="bg-darkBg text-white">
                    {m.id === user.id ? 'You' : m.full_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Splitting Checklist */}
          {groupMembers.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center px-0.5">
                <label className="text-xs font-semibold text-gray-300 tracking-wide uppercase flex items-center gap-1">
                  <Users size={12} className="text-indigo-400" />
                  <span>Split With (Equally)</span>
                </label>
                <button
                  type="button"
                  onClick={handleToggleAllMembers}
                  className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-wider focus:outline-none"
                >
                  {splitWith.length === groupMembers.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>

              <div className="max-h-48 overflow-y-auto border border-white/5 bg-black/20 rounded-xl p-3 flex flex-col gap-2">
                {groupMembers.map((member) => {
                  const isChecked = splitWith.includes(member.id);
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => handleToggleMemberSplit(member.id)}
                      className={`flex items-center justify-between p-2.5 rounded-lg text-xs font-semibold transition-all border text-left ${
                        isChecked
                          ? 'bg-indigo-600/10 border-indigo-500/20 text-white'
                          : 'bg-white/[0.01] border-transparent text-gray-400 hover:text-gray-300'
                      }`}
                    >
                      <span>{member.id === user.id ? 'You' : member.full_name}</span>
                      <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                        isChecked ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-gray-500'
                      }`}>
                        {isChecked && (
                          <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20">
                            <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" />
                          </svg>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Split calculation preview */}
              {splitWith.length > 0 && (
                <div className="flex items-center gap-2 p-3 bg-indigo-500/[0.03] border border-indigo-500/10 rounded-xl text-indigo-300 text-xs mt-1">
                  <Coins size={14} className="shrink-0" />
                  <span>
                    Each selected member's share: <strong className="text-white">{formatRupee(splitAmountPreview)}</strong> ({splitWith.length} way split)
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Optional Receipt Image Upload */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-300 tracking-wide uppercase px-0.5">
              Upload Receipt (Optional)
            </label>
            <div className="relative border border-dashed border-white/10 hover:border-indigo-500/30 rounded-xl p-4 flex flex-col items-center justify-center gap-2 bg-black/10 transition-colors cursor-pointer group">
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <FileImage size={24} className="text-gray-500 group-hover:text-indigo-400 transition-colors" />
              <span className="text-xs font-medium text-gray-400 group-hover:text-gray-300">
                {receiptFile ? receiptFile.name : 'Select receipt image or PDF'}
              </span>
              {receiptFile && (
                <span className="text-[10px] text-indigo-400 font-bold bg-indigo-500/5 px-2 py-0.5 rounded animate-pulse">
                  Ready to upload ({(receiptFile.size / 1024 / 1024).toFixed(2)} MB)
                </span>
              )}
            </div>
          </div>

          {/* Submit */}
          <Button
            type="submit"
            variant="primary"
            loading={btnLoading}
            disabled={groups.length === 0}
            className="w-full mt-2 py-3.5"
          >
            <span>Save Expense</span>
          </Button>
        </form>
      </GlassCard>
    </div>
  );
}
