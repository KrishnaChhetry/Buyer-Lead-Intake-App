import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getBuyerHistory } from '@/lib/actions/buyers';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const history = await getBuyerHistory(params.id, session.user.id);
    return NextResponse.json(history);
  } catch (error) {
    console.error('Error fetching buyer history:', error);
    if (error instanceof Error && error.message === 'Buyer not found') {
      return NextResponse.json({ error: 'Buyer not found' }, { status: 404 });
    }
    return NextResponse.json(
      { error: 'Failed to fetch buyer history' },
      { status: 500 }
    );
  }
}
