'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createBuyerSchema, type CreateBuyerInput } from '@/lib/validations/buyer';
import { Button } from '@/components/ui/button';

export function NewBuyerForm() {
  const { data: session } = useSession();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CreateBuyerInput>({
    resolver: zodResolver(createBuyerSchema),
    defaultValues: {
      tags: [],
    },
  });

  const propertyType = watch('propertyType');

  const onSubmit = async (data: CreateBuyerInput) => {
    if (!session?.user?.id) {
      setError('You must be signed in to create a buyer lead.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/buyers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create buyer lead');
      }

      const result = await response.json();
      router.push(`/buyers/${result.id}`);
    } catch (error) {
      console.error('Error creating buyer:', error);
      setError(error instanceof Error ? error.message : 'Failed to create buyer lead');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!session) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Please sign in to create a buyer lead.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {error && (
        <div className="glass-card rounded-md p-4 border border-red-500/30 bg-red-500/10">
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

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
                className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                placeholder="Enter full name"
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
                className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                placeholder="Enter email address"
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
                className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                placeholder="Enter phone number"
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
                className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                <option value="">Select city</option>
                <option value="Chandigarh">Chandigarh</option>
                <option value="Mohali">Mohali</option>
                <option value="Zirakpur">Zirakpur</option>
                <option value="Panchkula">Panchkula</option>
                <option value="Other">Other</option>
              </select>
              {errors.city && (
                <p className="mt-1 text-sm text-red-300">{errors.city.message}</p>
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
                className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                <option value="">Select property type</option>
                <option value="Apartment">Apartment</option>
                <option value="Villa">Villa</option>
                <option value="Plot">Plot</option>
                <option value="Office">Office</option>
                <option value="Retail">Retail</option>
              </select>
              {errors.propertyType && (
                <p className="mt-1 text-sm text-red-300">{errors.propertyType.message}</p>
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
                  className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                >
                  <option value="">Select BHK</option>
                  <option value="1">1 BHK</option>
                  <option value="2">2 BHK</option>
                  <option value="3">3 BHK</option>
                  <option value="4">4 BHK</option>
                  <option value="Studio">Studio</option>
                </select>
                {errors.bhk && (
                  <p className="mt-1 text-sm text-red-300">{errors.bhk.message}</p>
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
                className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                <option value="">Select purpose</option>
                <option value="Buy">Buy</option>
                <option value="Rent">Rent</option>
              </select>
              {errors.purpose && (
                <p className="mt-1 text-sm text-red-300">{errors.purpose.message}</p>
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
                className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                placeholder="Enter minimum budget"
              />
              {errors.budgetMin && (
                <p className="mt-1 text-sm text-red-300">{errors.budgetMin.message}</p>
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
                className="w-full sm:text-sm rounded-md bg.white/5 glass-border px-3 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                placeholder="Enter maximum budget"
              />
              {errors.budgetMax && (
                <p className="mt-1 text-sm text-red-300">{errors.budgetMax.message}</p>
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
                className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                <option value="">Select timeline</option>
                <option value="0-3m">0-3 months</option>
                <option value="3-6m">3-6 months</option>
                <option value=">6m">&gt;6 months</option>
                <option value="Exploring">Exploring</option>
              </select>
              {errors.timeline && (
                <p className="mt-1 text-sm text-red-300">{errors.timeline.message}</p>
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
                className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              >
                <option value="">Select source</option>
                <option value="Website">Website</option>
                <option value="Referral">Referral</option>
                <option value="Walk-in">Walk-in</option>
                <option value="Call">Call</option>
                <option value="Other">Other</option>
              </select>
              {errors.source && (
                <p className="mt-1 text-sm text-red-300">{errors.source.message}</p>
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
                className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                placeholder="Enter any additional notes"
              />
              {errors.notes && (
                <p className="mt-1 text-sm text-red-300">{errors.notes.message}</p>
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
                className="w-full sm:text-sm rounded-md bg-white/5 glass-border px-3 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                placeholder="Enter tags separated by commas"
                onChange={(e) => {
                  const tags = e.target.value.split(',').map(tag => tag.trim()).filter(Boolean);
                  register('tags').onChange({ target: { value: tags } });
                }}
              />
              <p className="mt-1 text-sm text-white/60">
                Separate multiple tags with commas
              </p>
              {errors.tags && (
                <p className="mt-1 text-sm text-red-300">{errors.tags.message}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end space-x-3">
        <Button
          type="button"
          className="btn-ghost"
          onClick={() => router.push('/buyers')}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary"
        >
          {isSubmitting ? 'Creating...' : 'Create Lead'}
        </Button>
      </div>
    </form>
  );
}
