'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate, debounce } from '@/lib/utils';
import { type BuyerFilters } from '@/lib/validations/buyer';
import { CsvImportExport } from '@/components/csv-import-export';
import { type CsvImportRow } from '@/lib/validations/buyer';

interface Buyer {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  city: string;
  propertyType: string;
  bhk: string | null;
  purpose: string;
  budgetMin: number | null;
  budgetMax: number | null;
  timeline: string;
  source: string;
  status: string;
  notes: string | null;
  tags: string[] | null;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
  ownerName: string | null;
}

interface BuyersResponse {
  buyers: Buyer[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function BuyersList() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [filters, setFilters] = useState<BuyerFilters>({
    search: searchParams.get('search') || '',
    city: searchParams.get('city') || undefined,
    propertyType: searchParams.get('propertyType') || undefined,
    status: searchParams.get('status') || undefined,
    timeline: searchParams.get('timeline') || undefined,
    page: parseInt(searchParams.get('page') || '1'),
    limit: 10,
    sortBy: 'updatedAt',
    sortOrder: 'desc',
  });

  const fetchBuyers = useCallback(async (filters: BuyerFilters) => {
    if (!session?.user?.id) return;
    
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.set(key, value.toString());
        }
      });

      const response = await fetch(`/api/buyers?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch buyers');
      
      const data: BuyersResponse = await response.json();
      setBuyers(data.buyers);
      setPagination(data.pagination);
    } catch (error) {
      console.error('Error fetching buyers:', error);
    } finally {
      setLoading(false);
    }
  }, [session?.user?.id]);

  const debouncedFetch = useCallback(
    debounce((filters: BuyerFilters) => {
      fetchBuyers(filters);
    }, 300),
    [fetchBuyers]
  );

  useEffect(() => {
    if (session?.user?.id) {
      fetchBuyers(filters);
    }
  }, [session?.user?.id, filters.page, filters.sortBy, filters.sortOrder]);

  useEffect(() => {
    if (session?.user?.id) {
      debouncedFetch(filters);
    }
  }, [filters.search, filters.city, filters.propertyType, filters.status, filters.timeline, debouncedFetch, session?.user?.id]);

  const updateFilters = (newFilters: Partial<BuyerFilters>) => {
    const updatedFilters = { ...filters, ...newFilters, page: 1 };
    setFilters(updatedFilters);
    
    // Update URL
    const params = new URLSearchParams();
    Object.entries(updatedFilters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, value.toString());
      }
    });
    router.push(`/buyers?${params.toString()}`);
  };

  const handleCsvImport = async (data: CsvImportRow[]) => {
    if (!session?.user?.id) return;
    
    setIsImporting(true);
    try {
      const response = await fetch('/api/buyers/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ buyers: data }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Import failed');
      }

      // Refresh the list
      await fetchBuyers(filters);
      alert(`Successfully imported ${data.length} buyers`);
    } catch (error) {
      console.error('Import error:', error);
      alert(error instanceof Error ? error.message : 'Import failed');
    } finally {
      setIsImporting(false);
    }
  };

  const handleCsvExport = async () => {
    if (!session?.user?.id) return;
    
    setIsExporting(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.set(key, value.toString());
        }
      });

      const response = await fetch(`/api/buyers/export?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Export failed');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Export error:', error);
      throw error;
    } finally {
      setIsExporting(false);
    }
  };

  const handleSearch = (search: string) => {
    updateFilters({ search });
  };

  const handleSort = (sortBy: string) => {
    const sortOrder = filters.sortBy === sortBy && filters.sortOrder === 'asc' ? 'desc' : 'asc';
    updateFilters({ sortBy: sortBy as any, sortOrder });
  };

  if (!session) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Please sign in to view buyers.</p>
        <Link href="/auth/signin">
          <Button className="mt-4">Sign In</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with CSV buttons */}
      <div className="flex justify-between items-center">
        <h1 className="heading-xl">Buyer Leads</h1>
        <CsvImportExport
          onImport={handleCsvImport}
          onExport={handleCsvExport}
          isImporting={isImporting}
          isExporting={isExporting}
        />
      </div>

      {/* Filters */}
      <div className="glass-card rounded-xl p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm text-white/80 mb-1">
              Search
            </label>
            <input
              type="text"
              placeholder="Name, phone, email..."
              value={filters.search}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-white/5 glass-border text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>
          
          <div>
            <label className="block text-sm text-white/80 mb-1">
              City
            </label>
            <select
              value={filters.city || ''}
              onChange={(e) => updateFilters({ city: e.target.value || undefined })}
              className="w-full px-3 py-2 rounded-md bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            >
              <option value="">All Cities</option>
              <option value="Chandigarh">Chandigarh</option>
              <option value="Mohali">Mohali</option>
              <option value="Zirakpur">Zirakpur</option>
              <option value="Panchkula">Panchkula</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-white/80 mb-1">
              Property Type
            </label>
            <select
              value={filters.propertyType || ''}
              onChange={(e) => updateFilters({ propertyType: e.target.value || undefined })}
              className="w-full px-3 py-2 rounded-md bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            >
              <option value="">All Types</option>
              <option value="Apartment">Apartment</option>
              <option value="Villa">Villa</option>
              <option value="Plot">Plot</option>
              <option value="Office">Office</option>
              <option value="Retail">Retail</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-white/80 mb-1">
              Status
            </label>
            <select
              value={filters.status || ''}
              onChange={(e) => updateFilters({ status: e.target.value || undefined })}
              className="w-full px-3 py-2 rounded-md bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            >
              <option value="">All Status</option>
              <option value="New">New</option>
              <option value="Qualified">Qualified</option>
              <option value="Contacted">Contacted</option>
              <option value="Visited">Visited</option>
              <option value="Negotiation">Negotiation</option>
              <option value="Converted">Converted</option>
              <option value="Dropped">Dropped</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-white/80 mb-1">
              Timeline
            </label>
            <select
              value={filters.timeline || ''}
              onChange={(e) => updateFilters({ timeline: e.target.value || undefined })}
              className="w-full px-3 py-2 rounded-md bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            >
              <option value="">All Timelines</option>
              <option value="0-3m">0-3 months</option>
              <option value="3-6m">3-6 months</option>
              <option value=">6m">&gt;6 months</option>
              <option value="Exploring">Exploring</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden sm:rounded-xl">
        {loading ? (
          <div className="p-6 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto"></div>
            <p className="mt-2 text-white/70">Loading buyers...</p>
          </div>
        ) : buyers.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-white/70">No buyers found.</p>
            <Link href="/buyers/new">
              <Button className="btn-primary mt-4">Create First Lead</Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10">
              <thead className="bg-white/5">
                <tr>
                  <th
                    className="px-6 py-3 text-left text-xs font-medium text-white/70 uppercase tracking-wider cursor-pointer hover:bg-white/5"
                    onClick={() => handleSort('fullName')}
                  >
                    Name {filters.sortBy === 'fullName' && (filters.sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/70 uppercase tracking-wider">
                    Phone
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/70 uppercase tracking-wider">
                    City
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/70 uppercase tracking-wider">
                    Property
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/70 uppercase tracking-wider">
                    Budget
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/70 uppercase tracking-wider">
                    Timeline
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/70 uppercase tracking-wider">
                    Status
                  </th>
                  <th
                    className="px-6 py-3 text-left text-xs font-medium text-white/70 uppercase tracking-wider cursor-pointer hover:bg-white/5"
                    onClick={() => handleSort('updatedAt')}
                  >
                    Updated {filters.sortBy === 'updatedAt' && (filters.sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-white/70 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {buyers.map((buyer) => (
                  <tr key={buyer.id} className="hover:bg-white/5">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium">
                        {buyer.fullName}
                      </div>
                      {buyer.email && (
                        <div className="text-sm text-white/70">{buyer.email}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {buyer.phone}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {buyer.city}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {buyer.propertyType}
                      {buyer.bhk && ` (${buyer.bhk} BHK)`}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {buyer.budgetMin && buyer.budgetMax
                        ? `${formatCurrency(buyer.budgetMin)} - ${formatCurrency(buyer.budgetMax)}`
                        : buyer.budgetMin
                        ? `Min: ${formatCurrency(buyer.budgetMin)}`
                        : buyer.budgetMax
                        ? `Max: ${formatCurrency(buyer.budgetMax)}`
                        : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {buyer.timeline}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        buyer.status === 'New' ? 'bg-blue-500/20 text-blue-300' :
                        buyer.status === 'Qualified' ? 'bg-green-500/20 text-green-300' :
                        buyer.status === 'Contacted' ? 'bg-yellow-500/20 text-yellow-200' :
                        buyer.status === 'Visited' ? 'bg-purple-500/20 text-purple-300' :
                        buyer.status === 'Negotiation' ? 'bg-orange-500/20 text-orange-300' :
                        buyer.status === 'Converted' ? 'bg-emerald-500/20 text-emerald-300' :
                        'bg-red-500/20 text-red-300'
                      }`}>
                        {buyer.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-white/70">
                      {formatDate(buyer.updatedAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <Link href={`/buyers/${buyer.id}`}>
                        <Button className="btn-ghost" size="sm">
                          View
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 flex items-center justify-between border-t border-white/10 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <Button
                className="btn-ghost"
                disabled={filters.page <= 1}
                onClick={() => updateFilters({ page: filters.page - 1 })}
              >
                Previous
              </Button>
              <Button
                className="btn-ghost"
                disabled={filters.page >= pagination.totalPages}
                onClick={() => updateFilters({ page: filters.page + 1 })}
              >
                Next
              </Button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-white/70">
                  Showing{' '}
                  <span className="font-medium">
                    {(filters.page - 1) * filters.limit + 1}
                  </span>{' '}
                  to{' '}
                  <span className="font-medium">
                    {Math.min(filters.page * filters.limit, pagination.total)}
                  </span>{' '}
                  of{' '}
                  <span className="font-medium">{pagination.total}</span>{' '}
                  results
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md -space-x-px">
                  <Button
                    className="btn-ghost"
                    size="sm"
                    disabled={filters.page <= 1}
                    onClick={() => updateFilters({ page: filters.page - 1 })}
                  >
                    Previous
                  </Button>
                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                    .filter(page => 
                      page === 1 || 
                      page === pagination.totalPages || 
                      Math.abs(page - filters.page) <= 2
                    )
                    .map((page, index, array) => (
                      <div key={page}>
                        {index > 0 && array[index - 1] !== page - 1 && (
                          <span className="relative inline-flex items-center px-4 py-2 glass-border bg-white/5 text-sm font-medium text-white/70">
                            ...
                          </span>
                        )}
                        <Button
                          className={page === filters.page ? "btn-primary" : "btn-ghost"}
                          size="sm"
                          onClick={() => updateFilters({ page })}
                        >
                          {page}
                        </Button>
                      </div>
                    ))}
                  <Button
                    className="btn-ghost"
                    size="sm"
                    disabled={filters.page >= pagination.totalPages}
                    onClick={() => updateFilters({ page: filters.page + 1 })}
                  >
                    Next
                  </Button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
