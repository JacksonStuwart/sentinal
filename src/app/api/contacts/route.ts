import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('contacts')
      .select('*, camera_contacts(camera_id, cameras(name))')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ contacts: data });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { name, email, phone, role, camera_ids } = await req.json();

    if (!name || !email) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 });
    }

    // Create contact
    const { data: contact, error } = await supabaseAdmin
      .from('contacts')
      .insert({ name, email, phone: phone || null, role: role || 'observer' })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Assign cameras if provided
    if (camera_ids && camera_ids.length > 0) {
      const assignments = camera_ids.map((cameraId: string) => ({
        camera_id: cameraId,
        contact_id: contact.id,
      }));

      await supabaseAdmin.from('camera_contacts').insert(assignments);
    }

    return NextResponse.json({ contact }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { id, name, email, phone, role, camera_ids } = await req.json();

    if (!id) {
      return NextResponse.json({ error: 'Contact ID is required' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (role) updateData.role = role;

    const { data: contact, error } = await supabaseAdmin
      .from('contacts')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Update camera assignments if provided
    if (camera_ids !== undefined) {
      // Remove existing assignments
      await supabaseAdmin
        .from('camera_contacts')
        .delete()
        .eq('contact_id', id);

      // Add new assignments
      if (camera_ids.length > 0) {
        const assignments = camera_ids.map((cameraId: string) => ({
          camera_id: cameraId,
          contact_id: id,
        }));
        await supabaseAdmin.from('camera_contacts').insert(assignments);
      }
    }

    return NextResponse.json({ contact });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Contact ID is required' }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from('contacts')
      .delete()
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
