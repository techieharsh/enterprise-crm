import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');

    const where: any = {};
    if (type && type !== 'ALL') {
      where.contractType = type;
    }

    const contracts = await prisma.contract.findMany({
      where,
      include: { organization: true, deal: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ contracts });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch documents' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { 
      organizationId, 
      title, 
      contractType, 
      value, 
      effectiveDate, 
      expiryDate, 
      content,
      dealId 
    } = body;

    if (!organizationId || !title || !String(title).trim() || String(title).trim().length < 3) {
      return NextResponse.json({ error: 'Organization and document title (minimum 3 characters) are required.' }, { status: 400 });
    }
    const numValue = value !== undefined && value !== '' ? Number(value) : 0;
    if (Number.isNaN(numValue) || numValue < 0) {
      return NextResponse.json({ error: 'Document value cannot be negative.' }, { status: 400 });
    }

    const docType = contractType || 'PROPOSAL';
    const count = await prisma.contract.count({ where: { contractType: docType } });
    
    // Custom document numbering prefix
    const prefix = docType === 'PROPOSAL' ? 'PRP' : docType === 'NOC' ? 'NOC' : docType;
    const contractNumber = `${prefix}-2026-${1000 + count}`;

    const contract = await prisma.contract.create({
      data: {
        title,
        contractNumber,
        organizationId,
        contractType: docType,
        value: parseFloat(value) || 0,
        dealId: dealId || null,
        status: 'SENT',
        effectiveDate: effectiveDate ? new Date(effectiveDate) : new Date(),
        expiryDate: expiryDate ? new Date(expiryDate) : new Date(Date.now() + 365 * 86400000),
        content: content || (docType === 'NOC' 
          ? 'This No Objection Certificate confirms all dues and obligations have been formally cleared with zero outstanding liabilities.' 
          : 'Commercial Scope of Work Proposal outlining technical deliverables, investment schedule, and acceptance criteria.'),
      },
      include: { organization: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: docType,
        entityId: contract.id,
        action: 'CREATE',
        details: `Created new ${docType} "${contract.title}" (${contract.contractNumber}) for ${contract.organization.name}`,
      },
    });

    return NextResponse.json({ success: true, contract });
  } catch (error) {
    console.error('Error creating document:', error);
    return NextResponse.json({ error: 'Failed to create document' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { id, action, signerName, signerEmail, signatureDataUrl } = body;

    if (!id) return NextResponse.json({ error: 'Document id required' }, { status: 400 });

    if (action === 'SIGN') {
      if (!signerName || !String(signerName).trim() || String(signerName).trim().length < 2) {
        return NextResponse.json({ error: 'Signer legal name is required (minimum 2 characters).' }, { status: 400 });
      }
      const now = new Date();
      // Generate SHA-256 certificate verification hash
      const hashPayload = `${id}:${signerName || session.name}:${now.toISOString()}:ENTERPRISE_CRM_SIG`;
      const certificateHash = crypto.createHash('sha256').update(hashPayload).digest('hex').substring(0, 32).toUpperCase();

      const contract = await prisma.contract.update({
        where: { id },
        data: {
          status: 'SIGNED',
          signedAt: now,
          signedByName: signerName || session.name,
          signerEmail: signerEmail || session.email,
          signatureDataUrl: signatureDataUrl || null,
          certificateHash: `CERT-${certificateHash}`,
        },
        include: { organization: true },
      });

      await prisma.auditLog.create({
        data: {
          userId: session.id,
          entityType: contract.contractType,
          entityId: id,
          action: 'E_SIGN',
          details: `${contract.contractType} ${contract.contractNumber} digitally signed by ${contract.signedByName} (Cert: ${contract.certificateHash})`,
        },
      });

      return NextResponse.json({ success: true, contract });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error updating document:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to update document' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Document id required' }, { status: 400 });

    await prisma.contract.delete({ where: { id } });
    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete document' }, { status: 500 });
  }
}
