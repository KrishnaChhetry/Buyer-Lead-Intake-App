import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getBuyerById, updateBuyer, deleteBuyer } from '@/lib/actions/buyers';
import { updateBuyerSchema } from '@/lib/validations/buyer';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const buyer = await getBuyerById(params.id, session.user.id);
    return NextResponse.json(buyer);
  } catch (error) {
    console.error('Error fetching buyer:', error);
    if (error instanceof Error && error.message === 'Buyer not found') {
      return NextResponse.json({ error: 'Buyer not found' }, { status: 404 });
    }
    return NextResponse.json(
      { error: 'Failed to fetch buyer' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = updateBuyerSchema.parse({
      ...body,
      id: params.id,
    });
    
    const buyer = await updateBuyer(validatedData, session.user.id);
    return NextResponse.json(buyer);
  } catch (error) {
    console.error('Error updating buyer:', error);
    if (error instanceof Error && error.message.includes('Record has been modified')) {
      return NextResponse.json(
        { error: error.message },
        { status: 409 }
      );
    }
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'You do not have permission to edit this buyer' },
        { status: 403 }
      );
    }
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to update buyer' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await deleteBuyer(params.id, session.user.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting buyer:', error);
    if (error instanceof Error && error.message === 'Buyer not found') {
      return NextResponse.json({ error: 'Buyer not found' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'You do not have permission to delete this buyer' },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to delete buyer' },
      { status: 500 }
    );
  }
}
