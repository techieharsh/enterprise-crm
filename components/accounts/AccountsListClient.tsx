'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatCurrency } from '@/lib/utils';
import { 
  Building2, 
  Search, 
  Plus, 
  Trash2, 
  ExternalLink, 
  Loader2, 
  CheckCircle2, 
  X,
  Filter
} from 'lucide-react';

interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isPrimary: boolean;
}

interface Organization {
  id: string;
  name: string;
  domain: string | null;
  industry: string | null;
  tier: string;
  size: string | null;
  annualRevenue: number | null;
  city: string | null;
  country: string | null;
  contacts: Contact[];
  projects: { id: string }[];
  invoices: { totalAmount: number }[];
  accountManager: { name: string } | null;
}

interface AccountsListClientProps {
  initialAccounts: Organization[];
}

export function AccountsListClient({ initialAccounts }: AccountsListClientProps) {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Organization[]>(initialAccounts);
  const [search, setSearch] = useState('');
  const [selectedTier, setSelectedTier] = useState<string>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Technology & SaaS');
  const [tier, setTier] = useState('TIER_1_ENTERPRISE');
  const [revenue, setRevenue] = useState('12000000');
  const [city, setCity] = useState('New York');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          industry,
          tier,
          annualRevenue: revenue,
          city,
          contactName,
          contactEmail,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create organization');

      const created: Organization = {
        ...data.organization,
        contacts: contactName && contactEmail ? [{
          id: `c_${Date.now()}`,
          firstName: contactName.split(' ')[0],
          lastName: contactName.split(' ').slice(1).join(' '),
          email: contactEmail,
          isPrimary: true,
        }] : [],
        projects: [],
        invoices: [],
        accountManager: { name: 'Alex Vance' },
      };

      setAccounts((prev) => [created, ...prev]);
      setShowCreateModal(false);
      setName('');
      setContactName('');
      setContactEmail('');
      setToast(`Created client organization "${name}"!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error creating account');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, orgName: string) => {
    if (!confirm(`Are you sure you want to delete client account "${orgName}"?`)) return;

    try {
      const res = await fetch(`/api/accounts?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete organization');

      setAccounts((prev) => prev.filter((a) => a.id !== id));
      setToast(`Deleted "${orgName}"`);
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error deleting account');
    }
  };

  const filteredAccounts = accounts.filter((acc) => {
    const matchesSearch =
      acc.name.toLowerCase().includes(search.toLowerCase()) ||
      (acc.city && acc.city.toLowerCase().includes(search.toLowerCase())) ||
      (acc.industry && acc.industry.toLowerCase().includes(search.toLowerCase()));
    const matchesTier = selectedTier === 'ALL' || acc.tier === selectedTier;
    return matchesSearch && matchesTier;
  });

  return (
    <div className="space-y-6">
      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center justify-between shadow-xs animate-in fade-in">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {toast}
          </span>
          <span className="text-[10px] text-emerald-600">Saved to Database</span>
        </div>
      )}

      {/* Header and Add Client Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-6 h-6 text-blue-600" />
            Client Accounts Directory (CRUD Enabled)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage {accounts.length} verified client accounts, add new organizations, and monitor accounts
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Add Client Organization</span>
        </button>
      </div>

      {/* Filters and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company name, city, or industry..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white text-slate-800"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-slate-500">Tier:</span>
          <select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Tiers ({accounts.length})</option>
            <option value="TIER_1_ENTERPRISE">Enterprise</option>
            <option value="TIER_2_MIDMARKET">Mid-Market</option>
            <option value="TIER_3_STARTUP">Startup</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Company Name</th>
                <th className="py-3 px-4">Tier & Industry</th>
                <th className="py-3 px-4">Primary Contact</th>
                <th className="py-3 px-4">Account Manager</th>
                <th className="py-3 px-4">Active Projects</th>
                <th className="py-3 px-4">Invoiced Total</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredAccounts.map((acc) => {
                const primaryContact = acc.contacts.find((c) => c.isPrimary) || acc.contacts[0];
                const totalBilled = acc.invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);

                return (
                  <tr key={acc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                          {acc.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">{acc.name}</div>
                          <div className="text-[10px] text-slate-400 font-normal">
                            {acc.city}, {acc.country}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          acc.tier === 'TIER_1_ENTERPRISE'
                            ? 'bg-purple-100 text-purple-700'
                            : acc.tier === 'TIER_2_MIDMARKET'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {acc.tier.replace('TIER_', '').replace('_', ' ')}
                      </span>
                      <div className="text-[10px] text-slate-400 mt-0.5">{acc.industry}</div>
                    </td>
                    <td className="py-3 px-4">
                      {primaryContact ? (
                        <div>
                          <div className="font-medium text-slate-800">
                            {primaryContact.firstName} {primaryContact.lastName}
                          </div>
                          <div className="text-[10px] text-slate-400">{primaryContact.email}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {acc.accountManager?.name || 'Unassigned'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md text-[11px]">
                        {acc.projects.length} Projects
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {formatCurrency(totalBilled)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href="/portal"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-800 bg-blue-50 px-2.5 py-1 rounded-md"
                        >
                          Portal <ExternalLink className="w-3 h-3" />
                        </Link>
                        <button
                          onClick={() => handleDelete(acc.id, acc.name)}
                          title="Delete account"
                          className="p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE ACCOUNT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                Add New Client Organization
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Company Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Helix BioTech Systems"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Industry</label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  >
                    <option value="Technology & SaaS">Technology & SaaS</option>
                    <option value="FinTech & Banking">FinTech & Banking</option>
                    <option value="Healthcare & Life Sciences">Healthcare & Life Sciences</option>
                    <option value="E-Commerce & Retail">E-Commerce & Retail</option>
                    <option value="Manufacturing & Logistics">Manufacturing & Logistics</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Account Tier</label>
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  >
                    <option value="TIER_1_ENTERPRISE">Tier 1: Enterprise</option>
                    <option value="TIER_2_MIDMARKET">Tier 2: Mid-Market</option>
                    <option value="TIER_3_STARTUP">Tier 3: Startup</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Annual Revenue (₹)</label>
                  <input
                    type="number"
                    value={revenue}
                    onChange={(e) => setRevenue(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Headquarters City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="font-bold text-slate-600 block mb-2">Primary Contact Details</span>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Contact Full Name"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  />
                  <input
                    type="email"
                    placeholder="Contact Work Email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Organization
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
