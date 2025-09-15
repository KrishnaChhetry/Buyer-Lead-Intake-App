import { db } from '@/lib/db';
import { buyers, buyerHistory, users } from '@/lib/db/schema';
import { createBuyerSchema, updateBuyerSchema, buyerFiltersSchema, type CreateBuyerInput, type UpdateBuyerInput, type BuyerFilters } from '@/lib/validations/buyer';
import { eq, and, or, desc, asc, ilike, count, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function createBuyer(data: CreateBuyerInput, ownerId: string) {
  const validatedData = createBuyerSchema.parse(data);
  
  const [buyer] = await db.insert(buyers).values({
    ...validatedData,
    ownerId,
  }).returning();

  // Create history entry
  await db.insert(buyerHistory).values({
    buyerId: buyer.id,
    changedBy: ownerId,
    diff: {
      created: { old: null, new: 'Lead created' }
    }
  });

  revalidatePath('/buyers');
  return buyer;
}

export async function updateBuyer(data: UpdateBuyerInput, userId: string) {
  const validatedData = updateBuyerSchema.parse(data);
  
  // Check ownership
  const existingBuyer = await db.select().from(buyers).where(eq(buyers.id, validatedData.id)).limit(1);
  if (!existingBuyer[0]) {
    throw new Error('Buyer not found');
  }
  
  if (existingBuyer[0].ownerId !== userId) {
    throw new Error('Unauthorized');
  }

  // Check for concurrency conflicts
  if (existingBuyer[0].updatedAt.getTime() !== validatedData.updatedAt.getTime()) {
    throw new Error('Record has been modified by another user. Please refresh and try again.');
  }

  const { id, updatedAt, ...updateData } = validatedData;
  
  const [updatedBuyer] = await db.update(buyers)
    .set({
      ...updateData,
      updatedAt: new Date(),
    })
    .where(eq(buyers.id, id))
    .returning();

  // Create history entry for changes
  const changes: Record<string, { old: any; new: any }> = {};
  Object.keys(updateData).forEach(key => {
    const oldValue = existingBuyer[0][key as keyof typeof existingBuyer[0]];
    const newValue = updateData[key as keyof typeof updateData];
    if (oldValue !== newValue) {
      changes[key] = { old: oldValue, new: newValue };
    }
  });

  if (Object.keys(changes).length > 0) {
    await db.insert(buyerHistory).values({
      buyerId: id,
      changedBy: userId,
      diff: changes
    });
  }

  revalidatePath('/buyers');
  revalidatePath(`/buyers/${id}`);
  return updatedBuyer;
}

export async function getBuyers(filters: BuyerFilters, userId: string) {
  const validatedFilters = buyerFiltersSchema.parse(filters);
  const { page, limit, search, sortBy, sortOrder, ...filterFields } = validatedFilters;
  
  const offset = (page - 1) * limit;
  
  // Build where conditions
  const whereConditions = [];
  
  // Add search condition
  if (search) {
    whereConditions.push(
      or(
        ilike(buyers.fullName, `%${search}%`),
        ilike(buyers.email, `%${search}%`),
        ilike(buyers.phone, `%${search}%`),
        ilike(buyers.notes, `%${search}%`)
      )!
    );
  }
  
  // Add filter conditions
  Object.entries(filterFields).forEach(([key, value]) => {
    if (value !== undefined) {
      whereConditions.push(eq(buyers[key as keyof typeof buyers], value));
    }
  });
  
  const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
  
  // Build order by
  const orderBy = sortOrder === 'asc' 
    ? asc(buyers[sortBy as keyof typeof buyers])
    : desc(buyers[sortBy as keyof typeof buyers]);
  
  // Get buyers with owner info
  const buyersList = await db
    .select({
      id: buyers.id,
      fullName: buyers.fullName,
      email: buyers.email,
      phone: buyers.phone,
      city: buyers.city,
      propertyType: buyers.propertyType,
      bhk: buyers.bhk,
      purpose: buyers.purpose,
      budgetMin: buyers.budgetMin,
      budgetMax: buyers.budgetMax,
      timeline: buyers.timeline,
      source: buyers.source,
      status: buyers.status,
      notes: buyers.notes,
      tags: buyers.tags,
      ownerId: buyers.ownerId,
      createdAt: buyers.createdAt,
      updatedAt: buyers.updatedAt,
      ownerName: users.name,
    })
    .from(buyers)
    .leftJoin(users, eq(buyers.ownerId, users.id))
    .where(whereClause)
    .orderBy(orderBy)
    .limit(limit)
    .offset(offset);
  
  // Get total count
  const [{ count: totalCount }] = await db
    .select({ count: count() })
    .from(buyers)
    .where(whereClause);
  
  return {
    buyers: buyersList,
    pagination: {
      page,
      limit,
      total: totalCount,
      totalPages: Math.ceil(totalCount / limit),
    }
  };
}

export async function getBuyerById(id: string, userId: string) {
  const [buyer] = await db
    .select({
      id: buyers.id,
      fullName: buyers.fullName,
      email: buyers.email,
      phone: buyers.phone,
      city: buyers.city,
      propertyType: buyers.propertyType,
      bhk: buyers.bhk,
      purpose: buyers.purpose,
      budgetMin: buyers.budgetMin,
      budgetMax: buyers.budgetMax,
      timeline: buyers.timeline,
      source: buyers.source,
      status: buyers.status,
      notes: buyers.notes,
      tags: buyers.tags,
      ownerId: buyers.ownerId,
      createdAt: buyers.createdAt,
      updatedAt: buyers.updatedAt,
      ownerName: users.name,
    })
    .from(buyers)
    .leftJoin(users, eq(buyers.ownerId, users.id))
    .where(eq(buyers.id, id))
    .limit(1);
  
  if (!buyer) {
    throw new Error('Buyer not found');
  }
  
  return buyer;
}

export async function getBuyerHistory(buyerId: string, userId: string) {
  // Check if user can access this buyer
  const buyer = await getBuyerById(buyerId, userId);
  
  const history = await db
    .select({
      id: buyerHistory.id,
      changedAt: buyerHistory.changedAt,
      diff: buyerHistory.diff,
      changedByName: users.name,
    })
    .from(buyerHistory)
    .leftJoin(users, eq(buyerHistory.changedBy, users.id))
    .where(eq(buyerHistory.buyerId, buyerId))
    .orderBy(desc(buyerHistory.changedAt))
    .limit(5);
  
  return history;
}

export async function deleteBuyer(id: string, userId: string) {
  // Check ownership
  const existingBuyer = await db.select().from(buyers).where(eq(buyers.id, id)).limit(1);
  if (!existingBuyer[0]) {
    throw new Error('Buyer not found');
  }
  
  if (existingBuyer[0].ownerId !== userId) {
    throw new Error('Unauthorized');
  }

  await db.delete(buyers).where(eq(buyers.id, id));
  
  revalidatePath('/buyers');
  return { success: true };
}
