'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatCurrency } from '@/lib/utils';
import { formatExportCurrency, ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { Modal } from '@/components/ui/Modal';
import { validateAccountForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';
import { 
  Building2, 
  Search, 
  Plus, 
  Trash2, 
  ExternalLink, 
  Loader2, 
  CheckCircle2, 
  X,
  Filter,
  ShieldCheck,
  Zap,
  Rocket,
  DollarSign,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Globe,
  Mail,
  MapPin,
  User,
  Briefcase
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
  phone?: string | null;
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

type SortField = 'name' | 'tier' | 'manager' | 'projects' | 'invoiced';
type SortDirection = 'asc' | 'desc';

export function AccountsListClient({ initialAccounts }: AccountsListClientProps) {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Organization[]>(initialAccounts);
  const [search, setSearch] = useState('');
  const [selectedTier, setSelectedTier] = useState<string>('ALL');
  
  // Sorting state
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(15);

  // Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Organization | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Create Form State
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Technology & SaaS');
  const [tier, setTier] = useState('TIER_1_ENTERPRISE');
  const [revenue, setRevenue] = useState('12000000');
  const [city, setCity] = useState('New York');
  const [country, setCountry] = useState('United States');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [createErrors, setCreateErrors] = useState<FieldErrors<'name' | 'industry' | 'tier' | 'revenue' | 'city' | 'contactName' | 'contactEmail'>>({});
  const [createServerError, setCreateServerError] = useState<string | null>(null);

  // Edit Form State
  const [editName, setEditName] = useState('');
  const [editIndustry, setEditIndustry] = useState('');
  const [editTier, setEditTier] = useState('');
  const [editRevenue, setEditRevenue] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editErrors, setEditErrors] = useState<FieldErrors<'name' | 'industry' | 'tier' | 'revenue' | 'city'>>({});
  const [editServerError, setEditServerError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateServerError(null);
    const errs = validateAccountForm({ name, industry, tier, revenue, city, contactName, contactEmail }, true);
    setCreateErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          industry,
          tier,
          annualRevenue: revenue,
          city,
          country,
          contactName: contactName.trim(),
          contactEmail: contactEmail.trim(),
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
      setCreateErrors({});
      setCreateServerError(null);
      setToast(`Successfully onboarded organization "${data.organization.name}"!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      setCreateServerError(err.message || 'Error creating organization');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (acc: Organization) => {
    setEditingAccount(acc);
    setEditName(acc.name);
    setEditIndustry(acc.industry || 'Technology & SaaS');
    setEditTier(acc.tier);
    setEditRevenue((acc.annualRevenue || 0).toString());
    setEditCity(acc.city || '');
    setEditCountry(acc.country || 'United States');
    setEditErrors({});
    setEditServerError(null);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    setEditServerError(null);
    const errs = validateAccountForm({ name: editName, industry: editIndustry, tier: editTier, revenue: editRevenue, city: editCity }, false);
    setEditErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/accounts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingAccount.id,
          name: editName.trim(),
          industry: editIndustry,
          tier: editTier,
          annualRevenue: editRevenue,
          city: editCity,
          country: editCountry,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update organization');

      setAccounts((prev) =>
        prev.map((a) =>
          a.id === editingAccount.id
            ? {
                ...a,
                name: editName.trim(),
                industry: editIndustry,
                tier: editTier,
                annualRevenue: parseFloat(editRevenue) || 0,
                city: editCity,
                country: editCountry,
              }
            : a
        )
      );

      setEditingAccount(null);
      setEditErrors({});
      setEditServerError(null);
      setToast(`Successfully updated organization "${editName}"!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      setEditServerError(err.message || 'Error updating organization');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, orgName: string) => {
    if (!confirm(`Are you sure you want to delete ${orgName}? This will permanently remove its associated records.`)) return;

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

  // Toggle sorting
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else {
        setSortField(null);
        setSortDirection('asc');
      }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  // Filtered accounts
  const filteredAccounts = useMemo(() => {
    const q = search.toLowerCase().trim();
    return accounts.filter((acc) => {
      const matchesSearch =
        !q ||
        acc.name.toLowerCase().includes(q) ||
        (acc.city && acc.city.toLowerCase().includes(q)) ||
        (acc.country && acc.country.toLowerCase().includes(q)) ||
        (acc.industry && acc.industry.toLowerCase().includes(q)) ||
        (acc.domain && acc.domain.toLowerCase().includes(q)) ||
        (acc.accountManager?.name && acc.accountManager.name.toLowerCase().includes(q)) ||
        acc.contacts.some(
          (c) =>
            `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q)
        );

      const matchesTier = selectedTier === 'ALL' || acc.tier === selectedTier;
      return matchesSearch && matchesTier;
    });
  }, [accounts, search, selectedTier]);

  // Sorted accounts
  const sortedAccounts = useMemo(() => {
    if (!sortField) return filteredAccounts;

    return [...filteredAccounts].sort((a, b) => {
      let valA: any = '';
      let valB: any = '';

      if (sortField === 'name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else if (sortField === 'tier') {
        const tierRank: Record<string, number> = {
          TIER_1_ENTERPRISE: 1,
          TIER_2_MIDMARKET: 2,
          TIER_3_STARTUP: 3,
        };
        valA = tierRank[a.tier] || 99;
        valB = tierRank[b.tier] || 99;
      } else if (sortField === 'manager') {
        valA = (a.accountManager?.name || '').toLowerCase();
        valB = (b.accountManager?.name || '').toLowerCase();
      } else if (sortField === 'projects') {
        valA = a.projects.length;
        valB = b.projects.length;
      } else if (sortField === 'invoiced') {
        valA = a.invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
        valB = b.invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredAccounts, sortField, sortDirection]);

  // Pagination calculations
  const totalItems = sortedAccounts.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedAccounts = useMemo(() => {
    if (pageSize >= 1000) return sortedAccounts;
    const startIndex = (currentPage - 1) * pageSize;
    return sortedAccounts.slice(startIndex, startIndex + pageSize);
  }, [sortedAccounts, currentPage, pageSize]);

  // Metrics
  const tier1Count = accounts.filter((a) => a.tier === 'TIER_1_ENTERPRISE').length;
  const tier2Count = accounts.filter((a) => a.tier === 'TIER_2_MIDMARKET').length;
  const tier3Count = accounts.filter((a) => a.tier === 'TIER_3_STARTUP').length;
  const totalInvoiced = accounts.reduce(
    (sum, a) => sum + a.invoices.reduce((s, inv) => s + inv.totalAmount, 0),
    0
  );

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-500" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-blue-600" />
    ) : (
      <ArrowDown className="w-3 h-3 text-blue-600" />
    );
  };

  const accountExportColumns: ExportColumn<Organization>[] = useMemo(
    () => [
      { header: 'Organization', accessor: (a) => a.name, widthWeight: 2.0 },
      { header: 'Tier', accessor: (a) => a.tier.replace('TIER_', '').replace('_', ' '), widthWeight: 1.2 },
      { header: 'Industry', accessor: (a) => a.industry || '-', widthWeight: 1.5 },
      { header: 'Location', accessor: (a) => [a.city, a.country].filter(Boolean).join(', ') || '-', widthWeight: 1.4 },
      {
        header: 'Primary Contact',
        accessor: (a) => {
          const c = a.contacts.find((x) => x.isPrimary) || a.contacts[0];
          return c ? `${c.firstName} ${c.lastName}` : '-';
        },
        widthWeight: 1.4,
      },
      {
        header: 'Contact Email',
        accessor: (a) => {
          const c = a.contacts.find((x) => x.isPrimary) || a.contacts[0];
          return c ? c.email : '-';
        },
        widthWeight: 1.7,
      },
      { header: 'Account Manager', accessor: (a) => a.accountManager?.name || 'Unassigned', widthWeight: 1.3 },
      { header: 'Projects', accessor: (a) => a.projects.length, widthWeight: 0.8, align: 'center' },
      {
        header: 'Total Invoiced',
        accessor: (a) => formatExportCurrency(a.invoices.reduce((s, inv) => s + inv.totalAmount, 0)),
        widthWeight: 1.2,
        align: 'right',
      },
    ],
    []
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-3 rounded-2xl flex items-center justify-between shadow-premium animate-slide-down">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {toast}
          </span>
          <span className="text-[10px] text-emerald-600 font-mono font-bold bg-white px-2 py-0.5 rounded-full border border-emerald-200">
            Registry Updated
          </span>
        </div>
      )}

      {/* Header and Add Client Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-2xs">
              <Building2 className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Client Accounts Directory
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Enterprise portfolio, commercial account governance & client portal access ({accounts.length} active organizations)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExportRecordsMenu
            filename="client-accounts-records"
            title="Client Accounts Directory"
            subtitle={`Tier Filter: ${selectedTier}`}
            columns={accountExportColumns}
            rows={sortedAccounts}
          />
          <button
            onClick={() => {
              setCreateErrors({});
              setCreateServerError(null);
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-glow-blue hover:shadow-lg transition-all transform hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>Add Client Organization</span>
          </button>
        </div>
      </div>

      {/* Account Portfolio Intelligence Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-stagger">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium crm-card-hover">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Enterprise (Tier 1)</span>
            <ShieldCheck className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{tier1Count} Accounts</div>
          <div className="text-[10px] text-purple-600 font-bold mt-1">
            Dedicated CSM & 24/7 SLA
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Mid-Market (Tier 2)</span>
            <Zap className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{tier2Count} Accounts</div>
          <div className="text-[10px] text-blue-600 font-bold mt-1">
            Growth stage retainers
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Startup (Tier 3)</span>
            <Rocket className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{tier3Count} Accounts</div>
          <div className="text-[10px] text-emerald-600 font-bold mt-1">
            Seed & Series A advisory
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Total Invoiced</span>
            <DollarSign className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{formatCurrency(totalInvoiced)}</div>
          <div className="text-[10px] text-indigo-600 font-bold mt-1">
            Lifetime contract billed
          </div>
        </div>
      </div>

      {/* Filters, Search Bar & Active Count */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-premium space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by company name, city, industry, contact, or manager..."
              className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white text-slate-800 transition-all font-medium"
            />
            {search && (
              <button
                onClick={() => {
                  setSearch('');
                  setCurrentPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-400 font-bold">Tier:</span>
              <select
                value={selectedTier}
                onChange={(e) => {
                  setSelectedTier(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <option value="ALL">All Tiers ({accounts.length})</option>
                <option value="TIER_1_ENTERPRISE">Enterprise ({tier1Count})</option>
                <option value="TIER_2_MIDMARKET">Mid-Market ({tier2Count})</option>
                <option value="TIER_3_STARTUP">Startup ({tier3Count})</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs border-l border-slate-200 pl-3">
              <span className="text-slate-400 font-bold">Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={1000}>All</option>
              </select>
            </div>
          </div>
        </div>

        {/* Filter status banner */}
        {(search || selectedTier !== 'ALL') && (
          <div className="flex items-center justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-xl text-slate-600 border border-slate-100">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900">
                Found {sortedAccounts.length} organization{sortedAccounts.length === 1 ? '' : 's'}
              </span>
              {search && (
                <span className="bg-blue-100 text-blue-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  Keyword: "{search}"
                </span>
              )}
              {selectedTier !== 'ALL' && (
                <span className="bg-purple-100 text-purple-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  Tier: {selectedTier.replace('TIER_', '').replace('_', ' ')}
                </span>
              )}
            </div>
            <button
              onClick={() => {
                setSearch('');
                setSelectedTier('ALL');
                setCurrentPage(1);
              }}
              className="text-blue-600 hover:text-blue-700 font-bold text-[11px] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-premium overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                <th
                  onClick={() => handleSort('name')}
                  className="py-3.5 px-5 cursor-pointer hover:bg-slate-100/80 transition-colors group select-none"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Company Name</span>
                    {getSortIcon('name')}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('tier')}
                  className="py-3.5 px-4 cursor-pointer hover:bg-slate-100/80 transition-colors group select-none"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Tier & Industry</span>
                    {getSortIcon('tier')}
                  </div>
                </th>
                <th className="py-3.5 px-4">Primary Contact</th>
                <th
                  onClick={() => handleSort('manager')}
                  className="py-3.5 px-4 cursor-pointer hover:bg-slate-100/80 transition-colors group select-none"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Account Manager</span>
                    {getSortIcon('manager')}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('projects')}
                  className="py-3.5 px-4 cursor-pointer hover:bg-slate-100/80 transition-colors group select-none"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Active Projects</span>
                    {getSortIcon('projects')}
                  </div>
                </th>
                <th
                  onClick={() => handleSort('invoiced')}
                  className="py-3.5 px-4 cursor-pointer hover:bg-slate-100/80 transition-colors group select-none"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Invoiced Total</span>
                    {getSortIcon('invoiced')}
                  </div>
                </th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {paginatedAccounts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Building2 className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="font-semibold text-slate-600">No client organizations found</p>
                    <p className="text-[11px] text-slate-400 mt-1">Try adjusting your keyword search or tier filter</p>
                  </td>
                </tr>
              ) : (
                paginatedAccounts.map((acc) => {
                  const primaryContact = acc.contacts.find((c) => c.isPrimary) || acc.contacts[0];
                  const totalBilled = acc.invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);

                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="py-3.5 px-5 font-bold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-blue-600 text-white flex items-center justify-center font-black text-xs flex-shrink-0 shadow-2xs">
                            {acc.name.charAt(0)}
                          </div>
                          <div>
                            <button
                              onClick={() => openEditModal(acc)}
                              className="font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors text-left cursor-pointer hover:underline"
                            >
                              {acc.name}
                            </button>
                            <div className="text-[10px] text-slate-400 font-normal">
                              {acc.city || 'Global HQ'}, {acc.country || 'USA'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            acc.tier === 'TIER_1_ENTERPRISE'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : acc.tier === 'TIER_2_MIDMARKET'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {acc.tier.replace('TIER_', '').replace('_', ' ')}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-0.5 font-medium">{acc.industry}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        {primaryContact ? (
                          <div>
                            <div className="font-bold text-slate-800">
                              {primaryContact.firstName} {primaryContact.lastName}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">{primaryContact.email}</div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">None registered</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-bold">
                        {acc.accountManager?.name || 'Unassigned'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg text-[10px] font-mono">
                          {acc.projects.length} Projects
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-black text-slate-900">
                        {formatCurrency(totalBilled)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(acc)}
                            title="Edit Organization Details"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            href={`/portal?orgId=${acc.id}`}
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 px-2.5 py-1.5 rounded-lg border border-emerald-200/60 transition-colors shadow-2xs"
                          >
                            <span>Portal</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                          <button
                            onClick={() => handleDelete(acc.id, acc.name)}
                            title="Delete account"
                            className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-800">{(currentPage - 1) * pageSize + 1}</span> to{' '}
              <span className="font-bold text-slate-800">
                {Math.min(currentPage * pageSize, totalItems)}
              </span>{' '}
              of <span className="font-bold text-slate-800">{totalItems}</span> organizations
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(totalPages, 7) }, (_, idx) => {
                  let pageNumber = idx + 1;
                  if (totalPages > 7 && currentPage > 4) {
                    pageNumber = currentPage - 3 + idx;
                    if (pageNumber > totalPages) return null;
                  }
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => setCurrentPage(pageNumber)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${
                        currentPage === pageNumber
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CREATE ACCOUNT MODAL */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        ariaLabel="Add New Client Organization"
        panelClassName="max-w-lg p-5 sm:p-6 space-y-4"
      >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                Add New Client Organization
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleCreate} className="space-y-4 text-xs">
              {createServerError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 font-semibold">
                  {createServerError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Company Name
                  <RequiredMark />
                </label>
                <input
                  type="text"
                  value={name}
                  aria-invalid={Boolean(createErrors.name)}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (createErrors.name) setCreateErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="e.g. Helix BioTech Systems"
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                    createErrors.name ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                  }`}
                />
                <FormFieldError message={createErrors.name} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Industry
                    <RequiredMark />
                  </label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold cursor-pointer"
                  >
                    <option value="Technology & SaaS">Technology & SaaS</option>
                    <option value="FinTech & Banking">FinTech & Banking</option>
                    <option value="Healthcare & Life Sciences">Healthcare & Life Sciences</option>
                    <option value="E-Commerce & Retail">E-Commerce & Retail</option>
                    <option value="Manufacturing & Logistics">Manufacturing & Logistics</option>
                  </select>
                  <FormFieldError message={createErrors.industry} />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Account Tier
                    <RequiredMark />
                  </label>
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold cursor-pointer"
                  >
                    <option value="TIER_1_ENTERPRISE">Tier 1: Enterprise</option>
                    <option value="TIER_2_MIDMARKET">Tier 2: Mid-Market</option>
                    <option value="TIER_3_STARTUP">Tier 3: Startup</option>
                  </select>
                  <FormFieldError message={createErrors.tier} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Annual Revenue (₹)
                    <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={revenue}
                    aria-invalid={Boolean(createErrors.revenue)}
                    onChange={(e) => {
                      setRevenue(e.target.value);
                      if (createErrors.revenue) setCreateErrors((p) => ({ ...p, revenue: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold ${
                      createErrors.revenue ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={createErrors.revenue} />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Headquarters City
                    <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={city}
                    aria-invalid={Boolean(createErrors.city)}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (createErrors.city) setCreateErrors((p) => ({ ...p, city: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold ${
                      createErrors.city ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={createErrors.city} />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="font-bold text-slate-600 block mb-2">Primary Contact Details (Optional)</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <input
                      type="text"
                      placeholder="Contact Full Name"
                      value={contactName}
                      aria-invalid={Boolean(createErrors.contactName)}
                      onChange={(e) => {
                        setContactName(e.target.value);
                        if (createErrors.contactName) setCreateErrors((p) => ({ ...p, contactName: undefined }));
                      }}
                      className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium ${
                        createErrors.contactName ? 'border-red-400' : 'border-slate-200'
                      }`}
                    />
                    <FormFieldError message={createErrors.contactName} />
                  </div>
                  <div>
                    <input
                      type="email"
                      placeholder="Contact Work Email"
                      value={contactEmail}
                      aria-invalid={Boolean(createErrors.contactEmail)}
                      onChange={(e) => {
                        setContactEmail(e.target.value);
                        if (createErrors.contactEmail) setCreateErrors((p) => ({ ...p, contactEmail: undefined }));
                      }}
                      className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium ${
                        createErrors.contactEmail ? 'border-red-400' : 'border-slate-200'
                      }`}
                    />
                    <FormFieldError message={createErrors.contactEmail} />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold shadow-glow-blue flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Organization
                </button>
              </div>
            </form>
      </Modal>

      {/* EDIT / VIEW DETAILS MODAL */}
      <Modal
        isOpen={Boolean(editingAccount)}
        onClose={() => setEditingAccount(null)}
        ariaLabel="Edit Client Organization"
        panelClassName="max-w-lg p-5 sm:p-6 space-y-4"
      >
        {editingAccount && (
          <>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0">
                  {editingAccount.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold text-slate-900 truncate">
                    Edit Client Organization
                  </h2>
                  <p className="text-[10px] text-slate-400 font-mono truncate">ID: {editingAccount.id}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleUpdate} className="space-y-4 text-xs">
              {editServerError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 font-semibold">
                  {editServerError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Company Name
                  <RequiredMark />
                </label>
                <input
                  type="text"
                  value={editName}
                  aria-invalid={Boolean(editErrors.name)}
                  onChange={(e) => {
                    setEditName(e.target.value);
                    if (editErrors.name) setEditErrors((p) => ({ ...p, name: undefined }));
                  }}
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 font-bold ${
                    editErrors.name ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                  }`}
                />
                <FormFieldError message={editErrors.name} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Industry
                    <RequiredMark />
                  </label>
                  <select
                    value={editIndustry}
                    onChange={(e) => setEditIndustry(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold cursor-pointer"
                  >
                    <option value="Technology & SaaS">Technology & SaaS</option>
                    <option value="FinTech & Banking">FinTech & Banking</option>
                    <option value="Healthcare & Life Sciences">Healthcare & Life Sciences</option>
                    <option value="E-Commerce & Retail">E-Commerce & Retail</option>
                    <option value="Manufacturing & Logistics">Manufacturing & Logistics</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Account Tier
                    <RequiredMark />
                  </label>
                  <select
                    value={editTier}
                    onChange={(e) => setEditTier(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold cursor-pointer"
                  >
                    <option value="TIER_1_ENTERPRISE">Tier 1: Enterprise</option>
                    <option value="TIER_2_MIDMARKET">Tier 2: Mid-Market</option>
                    <option value="TIER_3_STARTUP">Tier 3: Startup</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Annual Revenue (₹)
                    <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editRevenue}
                    aria-invalid={Boolean(editErrors.revenue)}
                    onChange={(e) => {
                      setEditRevenue(e.target.value);
                      if (editErrors.revenue) setEditErrors((p) => ({ ...p, revenue: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold ${
                      editErrors.revenue ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={editErrors.revenue} />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Headquarters City
                    <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={editCity}
                    aria-invalid={Boolean(editErrors.city)}
                    onChange={(e) => {
                      setEditCity(e.target.value);
                      if (editErrors.city) setEditErrors((p) => ({ ...p, city: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold ${
                      editErrors.city ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={editErrors.city} />
                </div>
              </div>

              {/* Readonly Account Meta */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Account Statistics
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white p-2 rounded-lg border border-slate-200/60">
                    <div className="text-slate-400 text-[10px]">Projects</div>
                    <div className="font-bold text-slate-900">{editingAccount.projects.length}</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-200/60">
                    <div className="text-slate-400 text-[10px]">Invoiced</div>
                    <div className="font-bold text-emerald-600 truncate">
                      {formatCurrency(editingAccount.invoices.reduce((s, i) => s + i.totalAmount, 0))}
                    </div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-200/60">
                    <div className="text-slate-400 text-[10px]">Manager</div>
                    <div className="font-bold text-slate-900 truncate">
                      {editingAccount.accountManager?.name || 'Unassigned'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <Link
                  href={`/portal?orgId=${editingAccount.id}`}
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Client Portal</span>
                </Link>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingAccount(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold shadow-glow-blue flex items-center gap-1.5 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </>
        )}
      </Modal>
    </div>
  );
}
