import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { buyers, buyerHistory } from '@/lib/db/schema';
import { createBuyerSchema, type CsvImportRow } from '@/lib/validations/buyer';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { buyers: buyersData } = body;

    if (!Array.isArray(buyersData) || buyersData.length === 0) {
      return NextResponse.json(
        { error: 'No buyers data provided' },
        { status: 400 }
      );
    }

    if (buyersData.length > 200) {
      return NextResponse.json(
        { error: 'Maximum 200 rows allowed per import' },
        { status: 400 }
      );
    }

    // Validate all rows
    const validatedBuyers: CsvImportRow[] = [];
    const errors: { row: number; message: string }[] = [];

    buyersData.forEach((buyerData, index) => {
      try {
        const validated = createBuyerSchema.parse(buyerData);
        validatedBuyers.push(validated);
      } catch (error) {
        if (error instanceof Error) {
          errors.push({ row: index + 1, message: error.message });
        }
      }
    });

    if (errors.length > 0) {
      return NextResponse.json(
        { error: 'Validation failed', details: errors },
        { status: 400 }
      );
    }

    // Insert in transaction
    const insertedBuyers = await db.transaction(async (tx) => {
      const results = [];
      
      for (const buyerData of validatedBuyers) {
        const [buyer] = await tx.insert(buyers).values({
          ...buyerData,
          ownerId: session.user.id,
        }).returning();

        // Create history entry
        await tx.insert(buyerHistory).values({
          buyerId: buyer.id,
          changedBy: session.user.id,
          diff: {
            created: { old: null, new: 'Lead created via CSV import' }
          }
        });

        results.push(buyer);
      }
      
      return results;
    });

    return NextResponse.json({
      success: true,
      imported: insertedBuyers.length,
      buyers: insertedBuyers,
    });
  } catch (error) {
    console.error('Error importing buyers:', error);
    return NextResponse.json(
      { error: 'Failed to import buyers' },
      { status: 500 }
    );
  }
}
