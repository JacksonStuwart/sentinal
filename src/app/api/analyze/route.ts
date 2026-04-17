import { NextRequest, NextResponse } from 'next/server';
import { analyzeFrame } from '@/lib/gemini';
import { supabaseAdmin, Incident } from '@/lib/supabase';
import { sendIncidentAlert } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const { frame, cameraId } = await req.json();

    if (!frame) {
      return NextResponse.json({ error: 'No frame data provided' }, { status: 400 });
    }

    // 1. Analyze frame with Gemini Vision AI
    const analysis = await analyzeFrame(frame);

    // 2. If no threat detected, return the result immediately
    if (!analysis.is_threat) {
      return NextResponse.json({
        is_threat: false,
        analysis,
      });
    }

    // 3. Threat detected — upload frame to Supabase Storage
    const frameBuffer = Buffer.from(frame, 'base64');
    const timestamp = Date.now();
    const fileName = `incident-${timestamp}.jpg`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from('incident-frames')
      .upload(fileName, frameBuffer, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      return NextResponse.json({ error: 'Failed to store frame' }, { status: 500 });
    }

    // 4. Get public URL for the stored frame
    const { data: urlData } = supabaseAdmin.storage
      .from('incident-frames')
      .getPublicUrl(fileName);

    const frameUrl = urlData.publicUrl;

    // 5. Insert incident record into database
    const incidentData = {
      camera_id: cameraId || null,
      threat_type: analysis.threat_type,
      severity: analysis.severity,
      description: analysis.description,
      frame_url: frameUrl,
      ai_analysis: analysis,
      confidence: analysis.confidence,
      notified: false,
      detected_at: new Date().toISOString(),
    };

    const { data: incident, error: insertError } = await supabaseAdmin
      .from('incidents')
      .insert(incidentData)
      .select()
      .single();

    if (insertError) {
      console.error('Database insert error:', insertError);
      return NextResponse.json({ error: 'Failed to log incident' }, { status: 500 });
    }

    // 6. Fetch associated contacts for this camera
      let contacts: { id: string; name: string; email: string; phone: string | null; role: 'admin' | 'security' | 'observer'; created_at: string }[] = [];
    if (cameraId) {
      const { data: cameraContacts } = await supabaseAdmin
        .from('camera_contacts')
        .select('contact_id, contacts(*)')
        .eq('camera_id', cameraId);

      contacts = cameraContacts?.map((cc: Record<string, unknown>) => cc.contacts as { id: string; name: string; email: string; phone: string | null; role: 'admin' | 'security' | 'observer'; created_at: string }).filter(Boolean) || [];
    }

    // If no camera-specific contacts, fetch all admin contacts
    if (contacts.length === 0) {
      const { data: adminContacts } = await supabaseAdmin
        .from('contacts')
        .select('*')
        .eq('role', 'admin');

      contacts = adminContacts || [];
    }

    // 7. Get camera name for the email
    let cameraName = 'Unknown Camera';
    if (cameraId) {
      const { data: camera } = await supabaseAdmin
        .from('cameras')
        .select('name')
        .eq('id', cameraId)
        .single();

      if (camera) cameraName = camera.name;
    }

    // 8. Send email alerts to all contacts
    let notifiedCount = 0;
    for (const contact of contacts) {
      const sent = await sendIncidentAlert(contact, incident as Incident, frameBuffer, cameraName);
      if (sent) notifiedCount++;
    }

    // 9. Update incident as notified
    if (notifiedCount > 0) {
      await supabaseAdmin
        .from('incidents')
        .update({ notified: true })
        .eq('id', incident.id);
    }

    return NextResponse.json({
      is_threat: true,
      analysis,
      incident_id: incident.id,
      notified_contacts: notifiedCount,
    });
  } catch (error) {
    console.error('Analysis API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: String(error) },
      { status: 500 }
    );
  }
}
