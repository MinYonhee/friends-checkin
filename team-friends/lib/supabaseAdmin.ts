import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder';

export const isMockMode = !process.env.NEXT_PUBLIC_SUPABASE_URL || url.includes('placeholder');

export const supabaseAdmin = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export interface MockMember {
  id: string;
  handle_x: string;
  nickname: string;
  pin_hash: string;
  role: 'member' | 'admin';
  has_stationhead: boolean;
  accounts_count: number;
  created_at: string;
}

export interface MockCheckin {
  id: string;
  member_id: string;
  checkin_date: string;
  period: 'diurna' | 'noturna' | 'dinamica';
  prints_count: number;
  accounts_used: number;
  sent_official_form: boolean;
  image_path: string | null;
  mock_preview_url: string | null;
  validation_status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface MockConfig {
  id: number;
  playlist_diurna_url: string;
  playlist_noturna_url: string;
  playlists_updated_at: string | null;
  official_form_url: string;
  score_friends: number;
  score_slow_dancing: number;
  score_updated_at: string;
  dynamic_active: boolean;
  dynamic_title: string;
  dynamic_url: string;
  dynamic_goal: number;
  dynamic_started_at: string | null;
  updated_at: string;
}

interface MockStore {
  members: MockMember[];
  checkins: MockCheckin[];
  config: MockConfig;
}

const globalForMock = globalThis as unknown as { __tfMockStore?: MockStore };

export function getMockDb(): MockStore {
  if (!globalForMock.__tfMockStore) {
    globalForMock.__tfMockStore = {
      members: [
        {
          id: 'mock-m1',
          handle_x: '@taehyungpink',
          nickname: 'Lia',
          pin_hash: '',
          role: 'member',
          has_stationhead: true,
          accounts_count: 3,
          created_at: '2026-12-13T12:00:00Z',
        },
        {
          id: 'mock-m2',
          handle_x: '@friendsvbr',
          nickname: 'Maju',
          pin_hash: '',
          role: 'member',
          has_stationhead: true,
          accounts_count: 2,
          created_at: '2026-12-13T12:00:00Z',
        },
        {
          id: 'mock-m3',
          handle_x: '@kimtae_inativo',
          nickname: 'Rafa',
          pin_hash: '',
          role: 'member',
          has_stationhead: false,
          accounts_count: 1,
          created_at: '2026-12-11T12:00:00Z',
        },
      ],
      checkins: [
        {
          id: 'mock-c1',
          member_id: 'mock-m1',
          checkin_date: '2026-12-14',
          period: 'diurna',
          prints_count: 3,
          accounts_used: 3,
          sent_official_form: true,
          image_path: null,
          mock_preview_url: null,
          validation_status: 'approved',
          rejection_reason: null,
          reviewed_by: null,
          reviewed_at: null,
          created_at: '2026-12-14T13:15:00Z',
        },
        {
          id: 'mock-c2',
          member_id: 'mock-m1',
          checkin_date: '2026-12-14',
          period: 'noturna',
          prints_count: 3,
          accounts_used: 3,
          sent_official_form: true,
          image_path: null,
          mock_preview_url: null,
          validation_status: 'approved',
          rejection_reason: null,
          reviewed_by: null,
          reviewed_at: null,
          created_at: '2026-12-14T14:00:00Z',
        },
        {
          id: 'mock-c3',
          member_id: 'mock-m2',
          checkin_date: '2026-12-13',
          period: 'noturna',
          prints_count: 2,
          accounts_used: 2,
          sent_official_form: true,
          image_path: null,
          mock_preview_url: null,
          validation_status: 'approved',
          rejection_reason: null,
          reviewed_by: null,
          reviewed_at: null,
          created_at: '2026-12-14T11:30:00Z',
        },
      ],
      config: {
        id: 1,
        playlist_diurna_url: 'https://open.spotify.com/playlist/27EYHN6AIcNpc7QgDJigfg',
        playlist_noturna_url: '',
        playlists_updated_at: '2026-12-14T12:00:00Z',
        official_form_url: '',
        score_friends: 50,
        score_slow_dancing: 53,
        score_updated_at: '2026-12-13T12:21:00Z',
        dynamic_active: false,
        dynamic_title: 'Dinâmica Surpresa na Stationhead',
        dynamic_url: 'https://www.stationhead.com',
        dynamic_goal: 380,
        dynamic_started_at: null,
        updated_at: new Date().toISOString(),
      },
    };
  }
  return globalForMock.__tfMockStore;
}