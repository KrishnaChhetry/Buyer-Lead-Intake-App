'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateBuyerSchema, type UpdateBuyerInput } from '@/lib/validations/buyer';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate } from '@/lib/utils';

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

interface HistoryEntry {
  id: string;
  changedAt: Date;
  diff: Record<string, { old: any; new: any }>;
  changedByName: string | null;
}

export function BuyerDetail({ buyerId }: { buyerId: string }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [buyer, setBuyer] = useState<Buyer | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<UpdateBuyerInput>({
    resolver: zodResolver(updateBuyerSchema),
  });

  const propertyType = watch('propertyType');

  useEffect(() => {
    if (session?.user?.id) {
      fetchBuyer();
    }
  }, [session?.user?.id, buyerId]);

  const fetchBuyer = async () => {
    try {
      const response = await fetch(`/api/buyers/${buyerId}`);
      if (!response.ok) {
        if (response.status === 404) {
          setError('Buyer not found');
        } else if (response.status === 403) {
          setError('You do not have permission to view this buyer');
        } else {
          setError('Failed to fetch buyer details');
        }
        return;
      }

      const data = await response.json();
      setBuyer(data);
      reset({
        ...data,
        updatedAt: new Date(data.updatedAt),
      });
    } catch (error) {
      console.error('Error fetching buyer:', error);
      setError('Failed to fetch buyer details');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await fetch(`/api/buyers/${buyerId}/history`);
      if (response.ok) {
        const data = await response.json();
        setHistory(data);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  const onSubmit = async (data: UpdateBuyerInput) => {
    if (!session?.user?.id || !buyer) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/buyers/${buyerId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update buyer');
      }

      const updatedBuyer = await response.json();
      setBuyer(updatedBuyer);
      setIsEditing(false);
      fetchHistory();
    } catch (error) {
      console.error('Error updating buyer:', error);
      setError(error instanceof Error ? error.message : 'Failed to update buyer');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!session?.user?.id || !buyer) return;
    if (!confirm('Are you sure you want to delete this buyer lead?')) return;

    try {
      const response = await fetch(`/api/buyers/${buyerId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete buyer');
      }

      router.push('/buyers');
    } catch (error) {
      console.error('Error deleting buyer:', error);
      setError(error instanceof Error ? error.message : 'Failed to delete buyer');
    }
  };

  useEffect(() => {
    if (buyer) {
      fetchHistory();
    }
  }, [buyer]);

  if (!session) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Please sign in to view buyer details.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto"></div>
        <p className="mt-2 text-white/70">Loading buyer details...</p>
      </div>
    );
  }

  if (error || !buyer) {
    return (
      <div className="text-center py-12">
        <p className="text-red-400">{error || 'Buyer not found'}</p>
        <Button
          className="btn-ghost mt-4"
          onClick={() => router.push('/buyers')}
        >
          Back to Buyers
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="heading-xl">{buyer.fullName}</h1>
          <p className="text-sm text-white/70">
            Created by {buyer.ownerName} on {formatDate(buyer.createdAt)}
          </p>
        </div>
        <div className="flex space-x-2">
          {!isEditing ? (
            <>
              <Button
                className="btn-ghost"
                onClick={() => setIsEditing(true)}
              >
                Edit
              </Button>
              <Button
                className="btn-ghost text-red-400"
                onClick={handleDelete}
              >
                Delete
              </Button>
            </>
          ) : (
            <>
              <Button
                className="btn-ghost"
                onClick={() => {
                  setIsEditing(false);
                  reset();
                }}
              >
                Cancel
              </Button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="glass-card border border-red-500/30 bg-red-500/10 rounded-md p-4">
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="glass-card px-4 py-5 sm:rounded-lg sm:p-6">
          <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
            {/* Full Name */}
            <div className="sm:col-span-3">
              <label htmlFor="fullName" className="block text-sm text-white/80">
                Full Name *
              </label>
              <div className="mt-1">
                <input
                  type="text"
                  {...register('fullName')}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                />
                {errors.fullName && (
                  <p className="mt-1 text-sm text-red-300">{errors.fullName.message}</p>
                )}
              </div>
            </div>

            {/* Email */}
            <div className="sm:col-span-3">
              <label htmlFor="email" className="block text-sm text-white/80">
                Email
              </label>
              <div className="mt-1">
                <input
                  type="email"
                  {...register('email')}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-300">{errors.email.message}</p>
                )}
              </div>
            </div>

            {/* Phone */}
            <div className="sm:col-span-3">
              <label htmlFor="phone" className="block text-sm text-white/80">
                Phone *
              </label>
              <div className="mt-1">
                <input
                  type="tel"
                  {...register('phone')}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                />
                {errors.phone && (
                  <p className="mt-1 text-sm text-red-300">{errors.phone.message}</p>
                )}
              </div>
            </div>

            {/* City */}
            <div className="sm:col-span-3">
              <label htmlFor="city" className="block text-sm text-white/80">
                City *
              </label>
              <div className="mt-1">
                <select
                  {...register('city')}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                >
                  <option value="Chandigarh">Chandigarh</option>
                  <option value="Mohali">Mohali</option>
                  <option value="Zirakpur">Zirakpur</option>
                  <option value="Panchkula">Panchkula</option>
                  <option value="Other">Other</option>
                </select>
                {errors.city && (
                  <p className="mt-1 text-sm text-red-600">{errors.city.message}</p>
                )}
              </div>
            </div>

            {/* Property Type */}
            <div className="sm:col-span-3">
              <label htmlFor="propertyType" className="block text-sm text-white/80">
                Property Type *
              </label>
              <div className="mt-1">
                <select
                  {...register('propertyType')}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                >
                  <option value="Apartment">Apartment</option>
                  <option value="Villa">Villa</option>
                  <option value="Plot">Plot</option>
                  <option value="Office">Office</option>
                  <option value="Retail">Retail</option>
                </select>
                {errors.propertyType && (
                  <p className="mt-1 text-sm text-red-600">{errors.propertyType.message}</p>
                )}
              </div>
            </div>

            {/* BHK - Only for Apartment and Villa */}
            {(propertyType === 'Apartment' || propertyType === 'Villa') && (
              <div className="sm:col-span-3">
                <label htmlFor="bhk" className="block text-sm text-white/80">
                  BHK *
                </label>
                <div className="mt-1">
                  <select
                    {...register('bhk')}
                    disabled={!isEditing}
                    className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                      !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                    }`}
                  >
                    <option value="1">1 BHK</option>
                    <option value="2">2 BHK</option>
                    <option value="3">3 BHK</option>
                    <option value="4">4 BHK</option>
                    <option value="Studio">Studio</option>
                  </select>
                  {errors.bhk && (
                    <p className="mt-1 text-sm text-red-600">{errors.bhk.message}</p>
                  )}
                </div>
              </div>
            )}

            {/* Purpose */}
            <div className="sm:col-span-3">
              <label htmlFor="purpose" className="block text-sm text-white/80">
                Purpose *
              </label>
              <div className="mt-1">
                <select
                  {...register('purpose')}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                >
                  <option value="Buy">Buy</option>
                  <option value="Rent">Rent</option>
                </select>
                {errors.purpose && (
                  <p className="mt-1 text-sm text-red-600">{errors.purpose.message}</p>
                )}
              </div>
            </div>

            {/* Budget Min */}
            <div className="sm:col-span-3">
              <label htmlFor="budgetMin" className="block text-sm text-white/80">
                Budget Min (INR)
              </label>
              <div className="mt-1">
                <input
                  type="number"
                  {...register('budgetMin', { valueAsNumber: true })}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                />
                {errors.budgetMin && (
                  <p className="mt-1 text-sm text-red-600">{errors.budgetMin.message}</p>
                )}
              </div>
            </div>

            {/* Budget Max */}
            <div className="sm:col-span-3">
              <label htmlFor="budgetMax" className="block text-sm text-white/80">
                Budget Max (INR)
              </label>
              <div className="mt-1">
                <input
                  type="number"
                  {...register('budgetMax', { valueAsNumber: true })}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                />
                {errors.budgetMax && (
                  <p className="mt-1 text-sm text-red-600">{errors.budgetMax.message}</p>
                )}
              </div>
            </div>

            {/* Timeline */}
            <div className="sm:col-span-3">
              <label htmlFor="timeline" className="block text-sm text-white/80">
                Timeline *
              </label>
              <div className="mt-1">
                <select
                  {...register('timeline')}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                >
                  <option value="0-3m">0-3 months</option>
                  <option value="3-6m">3-6 months</option>
                  <option value=">6m">&gt;6 months</option>
                  <option value="Exploring">Exploring</option>
                </select>
                {errors.timeline && (
                  <p className="mt-1 text-sm text-red-600">{errors.timeline.message}</p>
                )}
              </div>
            </div>

            {/* Source */}
            <div className="sm:col-span-3">
              <label htmlFor="source" className="block text-sm text-white/80">
                Source *
              </label>
              <div className="mt-1">
                <select
                  {...register('source')}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                >
                  <option value="Website">Website</option>
                  <option value="Referral">Referral</option>
                  <option value="Walk-in">Walk-in</option>
                  <option value="Call">Call</option>
                  <option value="Other">Other</option>
                </select>
                {errors.source && (
                  <p className="mt-1 text-sm text-red-600">{errors.source.message}</p>
                )}
              </div>
            </div>

            {/* Status */}
            <div className="sm:col-span-3">
              <label htmlFor="status" className="block text-sm text-white/80">
                Status *
              </label>
              <div className="mt-1">
                <select
                  {...register('status')}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                >
                  <option value="New">New</option>
                  <option value="Qualified">Qualified</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Visited">Visited</option>
                  <option value="Negotiation">Negotiation</option>
                  <option value="Converted">Converted</option>
                  <option value="Dropped">Dropped</option>
                </select>
                {errors.status && (
                  <p className="mt-1 text-sm text-red-600">{errors.status.message}</p>
                )}
              </div>
            </div>

            {/* Notes */}
            <div className="sm:col-span-6">
              <label htmlFor="notes" className="block text-sm text-white/80">
                Notes
              </label>
              <div className="mt-1">
                <textarea
                  {...register('notes')}
                  rows={3}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                />
                {errors.notes && (
                  <p className="mt-1 text-sm text-red-600">{errors.notes.message}</p>
                )}
              </div>
            </div>

            {/* Tags */}
            <div className="sm:col-span-6">
              <label htmlFor="tags" className="block text-sm text-white/80">
                Tags
              </label>
              <div className="mt-1">
                <input
                  type="text"
                  {...register('tags')}
                  disabled={!isEditing}
                  className={`w-full sm:text-sm rounded-md px-3 py-2 ${
                    !isEditing ? 'bg-white/5 glass-border text-white/80' : 'bg-white/5 glass-border text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]'
                  }`}
                  placeholder="Enter tags separated by commas"
                  onChange={(e) => {
                    const tags = e.target.value.split(',').map(tag => tag.trim()).filter(Boolean);
                    register('tags').onChange({ target: { value: tags } });
                  }}
                />
                {errors.tags && (
                  <p className="mt-1 text-sm text-red-600">{errors.tags.message}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {isEditing && (
          <div className="flex justify-end space-x-3">
            <Button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setIsEditing(false);
                reset();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        )}
      </form>

      {/* History */}
      {history.length > 0 && (
        <div className="glass-card sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium mb-4">Recent Changes</h3>
            <div className="space-y-4">
              {history.map((entry) => (
                <div key={entry.id} className="border-l-4 border-white/20 pl-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm text-white/70">
                        Changed by {entry.changedByName || 'Unknown'} on{' '}
                        {formatDate(entry.changedAt)}
                      </p>
                      <div className="mt-1 space-y-1">
                        {Object.entries(entry.diff).map(([field, change]) => (
                          <p key={field} className="text-sm">
                            <span className="font-medium">{field}:</span>{' '}
                            <span className="text-red-300">{String(change.old)}</span> →{' '}
                            <span className="text-green-300">{String(change.new)}</span>
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
