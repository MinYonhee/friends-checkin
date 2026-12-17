import { NextResponse } from 'next/server';
import { getMockDb, isMockMode, supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionMember } from '@/lib/auth';

const CAMPAIGN_START = '2026-12-14';
const MAX_MINUTES = 100000;

type MockStreamRow = {
  member_id: string;
  stream_date: string;
  streams_count: number;
  updated_at: string;
};

function getTodayBr(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date());
}

export async function POST(req: Request) {
  const member = await getSessionMember();
  if (!member) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }

  let body: {
    stream_date?: string;
    streams_count?: number;
    personal_stream_goal?: number | null;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const todayBr = getTodayBr();
  const streamDate = String(body.stream_date || todayBr);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(streamDate)) {
    return NextResponse.json({ error: 'Data inválida.' }, { status: 400 });
  }
  if (streamDate < CAMPAIGN_START || streamDate > todayBr) {
    return NextResponse.json(
      { error: 'Só é possível registrar minutos entre 14/12 e hoje.' },
      { status: 400 }
    );
  }

  const rawCount = Number(body.streams_count);
  if (!Number.isFinite(rawCount) || rawCount < 0 || rawCount > MAX_MINUTES) {
    return NextResponse.json(
      { error: `Informe um número válido de minutos (entre 0 e ${MAX_MINUTES.toLocaleString('pt-BR')}).` },
      { status: 400 }
    );
  }
  const streamsCount = Math.round(rawCount);

  let personalGoal: number | null | undefined = undefined;
  if (body.personal_stream_goal !== undefined) {
    if (body.personal_stream_goal === null || body.personal_stream_goal === 0) {
      personalGoal = null;
    } else {
      const g = Number(body.personal_stream_goal);
      if (Number.isFinite(g) && g >= 1 && g <= 50000) {
        personalGoal = Math.round(g);
      }
    }
  }

  const nowIso = new Date().toISOString();

  if (isMockMode) {
    const db = getMockDb() as ReturnType<typeof getMockDb> & {
      dailyStreams?: MockStreamRow[];
    };
    if (!db.dailyStreams) db.dailyStreams = [];

    const existing = db.dailyStreams.find(
      (s) => s.member_id === member.id && s.stream_date === streamDate
    );
    if (existing) {
      existing.streams_count = streamsCount;
      existing.updated_at = nowIso;
    } else {
      db.dailyStreams.push({
        member_id: member.id,
        stream_date: streamDate,
        streams_count: streamsCount,
        updated_at: nowIso,
      });
    }

    if (personalGoal !== undefined) {
      const m = db.members.find((x) => x.id === member.id) as
        | (typeof db.members)[number] & { personal_stream_goal?: number | null }
        | undefined;
      if (m) m.personal_stream_goal = personalGoal;
    }

    return NextResponse.json({
      ok: true,
      stream_date: streamDate,
      streams_count: streamsCount,
      personal_stream_goal: personalGoal,
    });
  }

  const { error: upsertError } = await supabaseAdmin.from('daily_streams').upsert(
    {
      member_id: member.id,
      stream_date: streamDate,
      streams_count: streamsCount,
      updated_at: nowIso,
    },
    { onConflict: 'member_id,stream_date' }
  );

  if (upsertError) {
    return NextResponse.json({ error: upsertError.message }, { status: 500 });
  }

  if (personalGoal !== undefined) {
    const { error: goalError } = await supabaseAdmin
      .from('members')
      .update({ personal_stream_goal: personalGoal })
      .eq('id', member.id);

    if (goalError) {
      return NextResponse.json({ error: goalError.message }, { status: 500 });
    }
  }

  return NextResponse.json({
    ok: true,
    stream_date: streamDate,
    streams_count: streamsCount,
    personal_stream_goal: personalGoal,
  });
}