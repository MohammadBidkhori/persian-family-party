-- ============================================================================
-- Persian Family Party Realtime Multiplayer App — Supabase Schema
-- Idempotent setup: Tables, Indexes, RLS, Realtime, RPCs & Persian Seed Data
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code CHAR(4) NOT NULL UNIQUE,
  host_token TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'LOBBY' CHECK (status IN ('LOBBY', 'PLAYING', 'FINISHED')),
  current_game INT NOT NULL DEFAULT 1 CHECK (current_game BETWEEN 1 AND 7),
  phase TEXT NOT NULL DEFAULT 'INTRO' CHECK (phase IN ('INTRO', 'ACTIVE', 'VOTING', 'REVEAL', 'LEADERBOARD', 'PODIUM')),
  current_item_id UUID NULL,
  round_number INT NOT NULL DEFAULT 0,
  timer_ends_at TIMESTAMPTZ NULL,
  active_family_id UUID NULL,
  active_player_id UUID NULL,
  used_item_ids UUID[] NOT NULL DEFAULT '{}'::UUID[],
  round_meta JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.families (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#3B82F6',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (room_id, name)
);

CREATE TABLE IF NOT EXISTS public.players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  player_token TEXT NOT NULL,
  score INT NOT NULL DEFAULT 0,
  is_connected BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (room_id, name)
);

CREATE TABLE IF NOT EXISTS public.game_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_type INT NOT NULL CHECK (game_type BETWEEN 1 AND 7),
  category TEXT NULL,
  difficulty TEXT NULL CHECK (difficulty IS NULL OR difficulty IN ('easy', 'medium', 'hard')),
  content JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  round_key TEXT NOT NULL,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  payload JSONB NOT NULL DEFAULT '{}'::JSONB,
  points_awarded INT NOT NULL DEFAULT 0,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (room_id, round_key, player_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_rooms_code ON public.rooms(code);
CREATE INDEX IF NOT EXISTS idx_families_room_id ON public.families(room_id);
CREATE INDEX IF NOT EXISTS idx_players_room_family ON public.players(room_id, family_id);
CREATE INDEX IF NOT EXISTS idx_game_items_lookup ON public.game_items(game_type, is_active, difficulty);
CREATE INDEX IF NOT EXISTS idx_submissions_room_round ON public.submissions(room_id, round_key);

-- ----------------------------------------------------------------------------
-- 2. Row Level Security (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;

-- Public read policies for realtime sync (all mutations go through SECURITY DEFINER RPCs)
DROP POLICY IF EXISTS rooms_select_all ON public.rooms;
CREATE POLICY rooms_select_all ON public.rooms FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS families_select_all ON public.families;
CREATE POLICY families_select_all ON public.families FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS players_select_all ON public.players;
CREATE POLICY players_select_all ON public.players FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS submissions_select_all ON public.submissions;
CREATE POLICY submissions_select_all ON public.submissions FOR SELECT TO anon, authenticated USING (true);

-- Admin full access to game_items (protected by Supabase Auth)
DROP POLICY IF EXISTS game_items_admin_all ON public.game_items;
CREATE POLICY game_items_admin_all ON public.game_items
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

-- ----------------------------------------------------------------------------
-- 3. Realtime Publication Setup
-- ----------------------------------------------------------------------------

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.families;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.players;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.submissions;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ----------------------------------------------------------------------------
-- 4. Helper & Core RPC Functions (SECURITY DEFINER)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_server_time()
RETURNS TIMESTAMPTZ
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOW();
$$;

-- Create a new room with a unique 4-digit code and default families
CREATE OR REPLACE FUNCTION public.create_room(p_family_names TEXT[] DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT;
  v_attempts INT := 0;
  v_host_token TEXT;
  v_room_id UUID;
  v_names TEXT[];
  v_colors TEXT[] := ARRAY['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#A855F7', '#EC4899', '#06B6D4', '#84CC16'];
  v_name TEXT;
  v_idx INT := 0;
  v_families JSONB := '[]'::JSONB;
BEGIN
  v_host_token := replace(gen_random_uuid()::text, '-', '');

  LOOP
    v_code := lpad((floor(random() * 9000) + 1000)::INT::TEXT, 4, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.rooms WHERE code = v_code);
    v_attempts := v_attempts + 1;
    IF v_attempts > 40 THEN
      RAISE EXCEPTION 'Could not generate a unique room code';
    END IF;
  END LOOP;

  INSERT INTO public.rooms (code, host_token, status, current_game, phase, round_number)
  VALUES (v_code, v_host_token, 'LOBBY', 1, 'INTRO', 0)
  RETURNING id INTO v_room_id;

  IF p_family_names IS NULL OR array_length(p_family_names, 1) IS NULL THEN
    v_names := ARRAY['خانواده عمو', 'خانواده خاله', 'خانواده دایی', 'خانواده عمه'];
  ELSE
    v_names := p_family_names;
  END IF;

  FOREACH v_name IN ARRAY v_names LOOP
    v_name := trim(v_name);
    IF v_name <> '' THEN
      v_idx := v_idx + 1;
      INSERT INTO public.families (room_id, name, color, sort_order)
      VALUES (v_room_id, v_name, v_colors[((v_idx - 1) % array_length(v_colors, 1)) + 1], v_idx)
      ON CONFLICT (room_id, name) DO NOTHING;
    END IF;
  END LOOP;

  SELECT COALESCE(jsonb_agg(to_jsonb(f) ORDER BY f.sort_order), '[]'::JSONB)
  INTO v_families
  FROM public.families f
  WHERE f.room_id = v_room_id;

  RETURN jsonb_build_object(
    'room_id', v_room_id,
    'code', v_code,
    'host_token', v_host_token,
    'families', v_families
  );
END;
$$;

-- Host adds or removes families in a room
CREATE OR REPLACE FUNCTION public.manage_family(
  p_room_id UUID,
  p_host_token TEXT,
  p_action TEXT,
  p_name TEXT DEFAULT NULL,
  p_family_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_colors TEXT[] := ARRAY['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#A855F7', '#EC4899', '#06B6D4', '#84CC16'];
  v_count INT;
  v_created public.families%ROWTYPE;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'اتاق پیدا نشد';
  END IF;
  IF v_room.host_token <> p_host_token THEN
    RAISE EXCEPTION 'دسترسی میزبان نامعتبر است';
  END IF;

  IF p_action = 'add' THEN
    IF p_name IS NULL OR trim(p_name) = '' THEN
      RAISE EXCEPTION 'نام خانواده نمی‌تواند خالی باشد';
    END IF;
    SELECT COUNT(*) INTO v_count FROM public.families WHERE room_id = p_room_id;
    INSERT INTO public.families (room_id, name, color, sort_order)
    VALUES (
      p_room_id,
      trim(p_name),
      v_colors[(v_count % array_length(v_colors, 1)) + 1],
      v_count + 1
    )
    ON CONFLICT (room_id, name) DO UPDATE SET name = EXCLUDED.name
    RETURNING * INTO v_created;

    RETURN jsonb_build_object('ok', true, 'family', to_jsonb(v_created));
  ELSIF p_action = 'remove' THEN
    IF p_family_id IS NULL THEN
      RAISE EXCEPTION 'شناسه خانواده ارسال نشده';
    END IF;
    DELETE FROM public.families WHERE id = p_family_id AND room_id = p_room_id;
    RETURN jsonb_build_object('ok', true);
  ELSE
    RAISE EXCEPTION 'عملیات نامعتبر است';
  END IF;
END;
$$;

-- Fetch room summary and families by 4-digit code (used by Join Screen)
CREATE OR REPLACE FUNCTION public.get_room_by_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_families JSONB;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE code = trim(p_code);
  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(f) ORDER BY f.sort_order), '[]'::JSONB)
  INTO v_families
  FROM public.families f
  WHERE f.room_id = v_room.id;

  RETURN jsonb_build_object(
    'found', true,
    'room_id', v_room.id,
    'code', v_room.code,
    'status', v_room.status,
    'families', v_families
  );
END;
$$;

-- Player joins a room
CREATE OR REPLACE FUNCTION public.join_room(
  p_code TEXT,
  p_player_name TEXT,
  p_family_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_family public.families%ROWTYPE;
  v_name TEXT;
  v_token TEXT;
  v_player public.players%ROWTYPE;
BEGIN
  v_name := trim(COALESCE(p_player_name, ''));
  IF v_name = '' THEN
    RAISE EXCEPTION 'لطفاً نام خود را وارد کنید';
  END IF;

  SELECT * INTO v_room FROM public.rooms WHERE code = trim(p_code);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'کد اتاق اشتباه است';
  END IF;

  SELECT * INTO v_family FROM public.families WHERE id = p_family_id AND room_id = v_room.id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'خانواده انتخاب‌شده معتبر نیست';
  END IF;

  IF EXISTS (SELECT 1 FROM public.players WHERE room_id = v_room.id AND lower(name) = lower(v_name)) THEN
    RAISE EXCEPTION 'این نام قبلاً در این اتاق ثبت شده است. لطفاً نام دیگری انتخاب کنید';
  END IF;

  v_token := replace(gen_random_uuid()::text, '-', '');

  INSERT INTO public.players (room_id, family_id, name, player_token, score, is_connected)
  VALUES (v_room.id, v_family.id, v_name, v_token, 0, TRUE)
  RETURNING * INTO v_player;

  RETURN jsonb_build_object(
    'room_id', v_room.id,
    'room_code', v_room.code,
    'player_id', v_player.id,
    'player_token', v_token,
    'player_name', v_player.name,
    'family_id', v_family.id,
    'family_name', v_family.name
  );
END;
$$;

-- Verify host credentials helper (for host reconnect by code + token)
CREATE OR REPLACE FUNCTION public.verify_host(p_code TEXT, p_host_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE code = trim(p_code) AND host_token = trim(p_host_token);
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false);
  END IF;
  RETURN jsonb_build_object(
    'ok', true,
    'room_id', v_room.id,
    'code', v_room.code
  );
END;
$$;

-- Host state machine transitions
CREATE OR REPLACE FUNCTION public.host_advance_state(
  p_room_id UUID,
  p_host_token TEXT,
  p_action TEXT,
  p_params JSONB DEFAULT '{}'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_game INT;
  v_item public.game_items%ROWTYPE;
  v_used UUID[];
  v_round INT;
  v_round_key TEXT;
  v_duration INT;
  v_active_player public.players%ROWTYPE;
  v_active_family_id UUID;
  v_active_player_id UUID;
  v_meta JSONB := '{}'::JSONB;
  v_jokes JSONB;
  v_joke_ids UUID[];
  v_player_count INT;
  v_next_idx INT;
  v_p RECORD;
  v_problems JSONB := '{}'::JSONB;
  v_op_roll INT;
  v_a INT;
  v_b INT;
  v_ans INT;
  v_expr TEXT;
  v_op TEXT;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'اتاق پیدا نشد';
  END IF;
  IF v_room.host_token <> p_host_token THEN
    RAISE EXCEPTION 'دسترسی میزبان نامعتبر است';
  END IF;

  v_used := COALESCE(v_room.used_item_ids, '{}'::UUID[]);

  -- 1. Select a game (goes to INTRO screen)
  IF p_action = 'select_game' THEN
    v_game := COALESCE((p_params->>'game')::INT, v_room.current_game);
    IF v_game < 1 OR v_game > 7 THEN
      RAISE EXCEPTION 'شماره بازی نامعتبر است';
    END IF;

    UPDATE public.rooms
    SET status = 'PLAYING',
        current_game = v_game,
        phase = 'INTRO',
        current_item_id = NULL,
        timer_ends_at = NULL,
        round_meta = jsonb_build_object('game', v_game),
        updated_at = NOW()
    WHERE id = p_room_id
    RETURNING * INTO v_room;

    RETURN jsonb_build_object('ok', true, 'room', to_jsonb(v_room) - 'host_token');

  -- 2. Start a new round for the current (or requested) game
  ELSIF p_action = 'start_round' THEN
    v_game := COALESCE((p_params->>'game')::INT, v_room.current_game);
    v_round := v_room.round_number + 1;
    v_round_key := format('g%s_r%s', v_game, v_round);

    -- Determine active player/family for turn-based games (3, 4, 5)
    IF v_game IN (3, 4, 5) THEN
      IF p_params ? 'active_player_id' AND NULLIF(p_params->>'active_player_id', '') IS NOT NULL THEN
        SELECT * INTO v_active_player
        FROM public.players
        WHERE id = (p_params->>'active_player_id')::UUID AND room_id = p_room_id;
      END IF;

      IF v_active_player.id IS NULL THEN
        SELECT COUNT(*) INTO v_player_count FROM public.players WHERE room_id = p_room_id;
        IF v_player_count = 0 THEN
          RAISE EXCEPTION 'هنوز هیچ بازیکنی وارد اتاق نشده است';
        END IF;

        IF v_room.active_player_id IS NULL THEN
          SELECT * INTO v_active_player
          FROM public.players
          WHERE room_id = p_room_id
          ORDER BY created_at ASC
          LIMIT 1;
        ELSE
          SELECT p.* INTO v_active_player
          FROM public.players p
          WHERE p.room_id = p_room_id
            AND p.created_at > COALESCE((SELECT created_at FROM public.players WHERE id = v_room.active_player_id), '1970-01-01'::TIMESTAMPTZ)
          ORDER BY p.created_at ASC
          LIMIT 1;

          IF v_active_player.id IS NULL THEN
            SELECT * INTO v_active_player
            FROM public.players
            WHERE room_id = p_room_id
            ORDER BY created_at ASC
            LIMIT 1;
          END IF;
        END IF;
      END IF;

      v_active_player_id := v_active_player.id;
      v_active_family_id := v_active_player.family_id;
    ELSE
      v_active_player_id := NULL;
      v_active_family_id := NULL;
    END IF;

    -- Game-specific round initialization
    IF v_game = 1 THEN
      SELECT * INTO v_item
      FROM public.game_items
      WHERE game_type = 1 AND is_active = TRUE AND NOT (id = ANY(v_used))
      ORDER BY random() LIMIT 1;

      IF v_item.id IS NULL THEN
        SELECT * INTO v_item
        FROM public.game_items
        WHERE game_type = 1 AND is_active = TRUE
        ORDER BY random() LIMIT 1;
        v_used := '{}'::UUID[];
      END IF;

      IF v_item.id IS NULL THEN
        RAISE EXCEPTION 'هیچ سوالی برای بازی ۱ فعال نیست';
      END IF;

      v_used := array_append(v_used, v_item.id);
      v_duration := COALESCE((v_item.content->>'duration_sec')::INT, 25);
      v_meta := jsonb_build_object(
        'round_key', v_round_key,
        'duration_sec', v_duration,
        'category', v_item.category,
        'question', v_item.content->>'question',
        'options', v_item.content->'options',
        'scored', false
      );

      UPDATE public.rooms
      SET status = 'PLAYING', current_game = 1, phase = 'ACTIVE',
          current_item_id = v_item.id, round_number = v_round,
          timer_ends_at = NOW() + make_interval(secs => v_duration),
          active_family_id = NULL, active_player_id = NULL,
          used_item_ids = v_used, round_meta = v_meta, updated_at = NOW()
      WHERE id = p_room_id RETURNING * INTO v_room;

    ELSIF v_game = 2 THEN
      SELECT * INTO v_item
      FROM public.game_items
      WHERE game_type = 2 AND is_active = TRUE AND NOT (id = ANY(v_used))
      ORDER BY random() LIMIT 1;

      IF v_item.id IS NULL THEN
        SELECT * INTO v_item
        FROM public.game_items
        WHERE game_type = 2 AND is_active = TRUE
        ORDER BY random() LIMIT 1;
        v_used := '{}'::UUID[];
      END IF;

      IF v_item.id IS NULL THEN
        RAISE EXCEPTION 'هیچ سوالی برای بازی ۲ فعال نیست';
      END IF;

      v_used := array_append(v_used, v_item.id);
      v_duration := COALESCE((v_item.content->>'duration_sec')::INT, 25);
      v_meta := jsonb_build_object(
        'round_key', v_round_key,
        'duration_sec', v_duration,
        'question', v_item.content->>'question',
        'unit', COALESCE(v_item.content->>'unit', ''),
        'scored', false
      );

      UPDATE public.rooms
      SET status = 'PLAYING', current_game = 2, phase = 'ACTIVE',
          current_item_id = v_item.id, round_number = v_round,
          timer_ends_at = NOW() + make_interval(secs => v_duration),
          active_family_id = NULL, active_player_id = NULL,
          used_item_ids = v_used, round_meta = v_meta, updated_at = NOW()
      WHERE id = p_room_id RETURNING * INTO v_room;

    ELSIF v_game = 3 THEN
      v_meta := jsonb_build_object(
        'round_key', v_round_key,
        'step', 'PICK_DIFFICULTY',
        'scored', false
      );

      UPDATE public.rooms
      SET status = 'PLAYING', current_game = 3, phase = 'ACTIVE',
          current_item_id = NULL, round_number = v_round,
          timer_ends_at = NULL,
          active_family_id = v_active_family_id,
          active_player_id = v_active_player_id,
          round_meta = v_meta, updated_at = NOW()
      WHERE id = p_room_id RETURNING * INTO v_room;

    ELSIF v_game = 4 THEN
      SELECT * INTO v_item
      FROM public.game_items
      WHERE game_type = 4 AND is_active = TRUE AND NOT (id = ANY(v_used))
      ORDER BY random() LIMIT 1;

      IF v_item.id IS NULL THEN
        SELECT * INTO v_item
        FROM public.game_items
        WHERE game_type = 4 AND is_active = TRUE
        ORDER BY random() LIMIT 1;
        v_used := '{}'::UUID[];
      END IF;

      IF v_item.id IS NULL THEN
        RAISE EXCEPTION 'هیچ سوالی برای بازی ۴ فعال نیست';
      END IF;

      v_used := array_append(v_used, v_item.id);
      v_duration := 10;
      v_meta := jsonb_build_object(
        'round_key', v_round_key,
        'duration_sec', v_duration,
        'letter', v_item.content->>'letter',
        'category', v_item.content->>'category',
        'required_count', COALESCE((v_item.content->>'required_count')::INT, 3),
        'scored', false
      );

      UPDATE public.rooms
      SET status = 'PLAYING', current_game = 4, phase = 'ACTIVE',
          current_item_id = v_item.id, round_number = v_round,
          timer_ends_at = NOW() + make_interval(secs => v_duration),
          active_family_id = v_active_family_id,
          active_player_id = v_active_player_id,
          used_item_ids = v_used, round_meta = v_meta, updated_at = NOW()
      WHERE id = p_room_id RETURNING * INTO v_room;

    ELSIF v_game = 5 THEN
      -- Draw up to 3 unused jokes
      SELECT
        COALESCE(jsonb_agg(jsonb_build_object('id', j.id, 'joke_text', j.content->>'joke_text')), '[]'::JSONB),
        COALESCE(array_agg(j.id), '{}'::UUID[])
      INTO v_jokes, v_joke_ids
      FROM (
        SELECT id, content
        FROM public.game_items
        WHERE game_type = 5 AND is_active = TRUE AND NOT (id = ANY(v_used))
        ORDER BY random()
        LIMIT 3
      ) j;

      IF jsonb_array_length(v_jokes) < 3 THEN
        SELECT
          COALESCE(jsonb_agg(jsonb_build_object('id', j.id, 'joke_text', j.content->>'joke_text')), '[]'::JSONB),
          COALESCE(array_agg(j.id), '{}'::UUID[])
        INTO v_jokes, v_joke_ids
        FROM (
          SELECT id, content
          FROM public.game_items
          WHERE game_type = 5 AND is_active = TRUE
          ORDER BY random()
          LIMIT 3
        ) j;
        v_used := '{}'::UUID[];
      END IF;

      v_used := v_used || v_joke_ids;
      v_meta := jsonb_build_object(
        'round_key', v_round_key,
        'step', 'PICK_JOKE',
        'offered_jokes', v_jokes,
        'scored', false
      );

      UPDATE public.rooms
      SET status = 'PLAYING', current_game = 5, phase = 'ACTIVE',
          current_item_id = NULL, round_number = v_round,
          timer_ends_at = NULL,
          active_family_id = v_active_family_id,
          active_player_id = v_active_player_id,
          used_item_ids = v_used, round_meta = v_meta, updated_at = NOW()
      WHERE id = p_room_id RETURNING * INTO v_room;

    ELSIF v_game = 6 THEN
      SELECT * INTO v_item
      FROM public.game_items
      WHERE game_type = 6 AND is_active = TRUE AND NOT (id = ANY(v_used))
      ORDER BY random() LIMIT 1;

      IF v_item.id IS NULL THEN
        SELECT * INTO v_item
        FROM public.game_items
        WHERE game_type = 6 AND is_active = TRUE
        ORDER BY random() LIMIT 1;
        v_used := '{}'::UUID[];
      END IF;

      IF v_item.id IS NULL THEN
        RAISE EXCEPTION 'هیچ سوالی برای بازی ۶ فعال نیست';
      END IF;

      v_used := array_append(v_used, v_item.id);
      v_duration := COALESCE((v_item.content->>'duration_sec')::INT, 25);
      v_meta := jsonb_build_object(
        'round_key', v_round_key,
        'duration_sec', v_duration,
        'question', v_item.content->>'question',
        'scored', false
      );

      UPDATE public.rooms
      SET status = 'PLAYING', current_game = 6, phase = 'ACTIVE',
          current_item_id = v_item.id, round_number = v_round,
          timer_ends_at = NOW() + make_interval(secs => v_duration),
          active_family_id = NULL, active_player_id = NULL,
          used_item_ids = v_used, round_meta = v_meta, updated_at = NOW()
      WHERE id = p_room_id RETURNING * INTO v_room;

    ELSIF v_game = 7 THEN
      v_problems := '{}'::JSONB;
      FOR v_p IN SELECT id FROM public.players WHERE room_id = p_room_id LOOP
        v_op_roll := floor(random() * 3)::INT;
        IF v_op_roll = 0 THEN
          v_a := 11 + floor(random() * 59)::INT;
          v_b := 11 + floor(random() * 59)::INT;
          v_ans := v_a + v_b;
          v_expr := format('%s + %s', v_a, v_b);
          v_op := 'add';
        ELSIF v_op_roll = 1 THEN
          v_a := 30 + floor(random() * 60)::INT;
          v_b := 11 + floor(random() * (v_a - 15))::INT;
          v_ans := v_a - v_b;
          v_expr := format('%s − %s', v_a, v_b);
          v_op := 'sub';
        ELSE
          v_a := 2 + floor(random() * 8)::INT;
          v_b := 11 + floor(random() * 19)::INT;
          v_ans := v_a * v_b;
          v_expr := format('%s × %s', v_a, v_b);
          v_op := 'mul';
        END IF;

        v_problems := v_problems || jsonb_build_object(
          v_p.id::TEXT,
          jsonb_build_object('expr', v_expr, 'op', v_op, 'answer', v_ans)
        );
      END LOOP;

      v_duration := 15;
      v_meta := jsonb_build_object(
        'round_key', v_round_key,
        'duration_sec', v_duration,
        'problems', v_problems,
        'scored', false
      );

      UPDATE public.rooms
      SET status = 'PLAYING', current_game = 7, phase = 'ACTIVE',
          current_item_id = NULL, round_number = v_round,
          timer_ends_at = NOW() + make_interval(secs => v_duration),
          active_family_id = NULL, active_player_id = NULL,
          round_meta = v_meta, updated_at = NOW()
      WHERE id = p_room_id RETURNING * INTO v_room;
    END IF;

    RETURN jsonb_build_object('ok', true, 'room', to_jsonb(v_room) - 'host_token');

  -- 3. Move to VOTING phase (Games 4 and 5)
  ELSIF p_action = 'start_voting' THEN
    UPDATE public.rooms
    SET phase = 'VOTING',
        timer_ends_at = NULL,
        round_meta = COALESCE(round_meta, '{}'::JSONB) || jsonb_build_object('step', 'VOTING'),
        updated_at = NOW()
    WHERE id = p_room_id
    RETURNING * INTO v_room;

    RETURN jsonb_build_object('ok', true, 'room', to_jsonb(v_room) - 'host_token');

  -- 4. Show leaderboard
  ELSIF p_action = 'show_leaderboard' THEN
    UPDATE public.rooms
    SET phase = 'LEADERBOARD',
        timer_ends_at = NULL,
        updated_at = NOW()
    WHERE id = p_room_id
    RETURNING * INTO v_room;

    RETURN jsonb_build_object('ok', true, 'room', to_jsonb(v_room) - 'host_token');

  -- 5. Show final podium
  ELSIF p_action = 'show_podium' THEN
    UPDATE public.rooms
    SET status = 'FINISHED',
        phase = 'PODIUM',
        timer_ends_at = NULL,
        updated_at = NOW()
    WHERE id = p_room_id
    RETURNING * INTO v_room;

    RETURN jsonb_build_object('ok', true, 'room', to_jsonb(v_room) - 'host_token');

  -- 6. Return to lobby
  ELSIF p_action = 'reset_lobby' THEN
    UPDATE public.rooms
    SET status = 'LOBBY',
        phase = 'INTRO',
        timer_ends_at = NULL,
        current_item_id = NULL,
        round_meta = '{}'::JSONB,
        updated_at = NOW()
    WHERE id = p_room_id
    RETURNING * INTO v_room;

    RETURN jsonb_build_object('ok', true, 'room', to_jsonb(v_room) - 'host_token');

  ELSE
    RAISE EXCEPTION 'عملیات میزبان نامعتبر است: %', p_action;
  END IF;
END;
$$;

-- Player actions & idempotent submissions
CREATE OR REPLACE FUNCTION public.submit_action(
  p_room_id UUID,
  p_player_id UUID,
  p_player_token TEXT,
  p_action TEXT,
  p_payload JSONB DEFAULT '{}'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_player public.players%ROWTYPE;
  v_item public.game_items%ROWTYPE;
  v_diff TEXT;
  v_pts INT;
  v_used UUID[];
  v_round_key TEXT;
  v_inserted_id UUID;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'اتاق پیدا نشد';
  END IF;

  SELECT * INTO v_player FROM public.players WHERE id = p_player_id AND room_id = p_room_id;
  IF NOT FOUND OR v_player.player_token <> p_player_token THEN
    RAISE EXCEPTION 'احراز هویت بازیکن نامعتبر است';
  END IF;

  -- Game 3: Active actor picks difficulty
  IF p_action = 'pantomime_pick_difficulty' THEN
    IF v_room.current_game <> 3 OR v_room.phase <> 'ACTIVE' THEN
      RAISE EXCEPTION 'در حال حاضر نمی‌توانید سختی پانتومیم را انتخاب کنید';
    END IF;
    IF v_room.active_player_id <> p_player_id THEN
      RAISE EXCEPTION 'فقط بازیگر فعلی می‌تواند سختی را انتخاب کند';
    END IF;

    v_diff := COALESCE(p_payload->>'difficulty', 'easy');
    IF v_diff NOT IN ('easy', 'medium', 'hard') THEN
      RAISE EXCEPTION 'سطح سختی نامعتبر است';
    END IF;

    v_pts := CASE v_diff WHEN 'easy' THEN 10 WHEN 'medium' THEN 20 ELSE 30 END;
    v_used := COALESCE(v_room.used_item_ids, '{}'::UUID[]);

    SELECT * INTO v_item
    FROM public.game_items
    WHERE game_type = 3 AND difficulty = v_diff AND is_active = TRUE AND NOT (id = ANY(v_used))
    ORDER BY random() LIMIT 1;

    IF v_item.id IS NULL THEN
      SELECT * INTO v_item
      FROM public.game_items
      WHERE game_type = 3 AND difficulty = v_diff AND is_active = TRUE
      ORDER BY random() LIMIT 1;
    END IF;

    IF v_item.id IS NULL THEN
      RAISE EXCEPTION 'کلمه‌ای با این سطح سختی پیدا نشد';
    END IF;

    v_used := array_append(v_used, v_item.id);

    UPDATE public.rooms
    SET current_item_id = v_item.id,
        used_item_ids = v_used,
        timer_ends_at = NOW() + INTERVAL '90 seconds',
        round_meta = COALESCE(round_meta, '{}'::JSONB) || jsonb_build_object(
          'step', 'ACTING',
          'difficulty', v_diff,
          'points', v_pts,
          'word', v_item.content->>'word',
          'duration_sec', 90
        ),
        updated_at = NOW()
    WHERE id = p_room_id;

    RETURN jsonb_build_object('ok', true, 'word', v_item.content->>'word', 'difficulty', v_diff, 'points', v_pts);

  -- Game 5: Active performer picks one of the 3 jokes or own joke
  ELSIF p_action = 'joke_select' THEN
    IF v_room.current_game <> 5 OR v_room.phase <> 'ACTIVE' THEN
      RAISE EXCEPTION 'در این مرحله نمی‌توانید جوک انتخاب کنید';
    END IF;
    IF v_room.active_player_id <> p_player_id THEN
      RAISE EXCEPTION 'فقط اجراکننده فعلی می‌تواند جوک را انتخاب کند';
    END IF;

    UPDATE public.rooms
    SET round_meta = COALESCE(round_meta, '{}'::JSONB) || jsonb_build_object(
          'step', 'TELLING',
          'is_custom_joke', COALESCE((p_payload->>'is_custom')::BOOLEAN, false),
          'selected_joke_text', COALESCE(p_payload->>'joke_text', 'جوک خودم را تعریف می‌کنم!')
        ),
        updated_at = NOW()
    WHERE id = p_room_id;

    RETURN jsonb_build_object('ok', true);

  -- Generic idempotent submission (Games 1, 2, 4, 5, 6)
  ELSIF p_action = 'submit' THEN
    v_round_key := v_room.round_meta->>'round_key';
    IF v_round_key IS NULL OR v_round_key = '' THEN
      RAISE EXCEPTION 'دور فعالی وجود ندارد';
    END IF;

    -- Phase validation
    IF v_room.current_game IN (1, 2, 6, 7) AND v_room.phase <> 'ACTIVE' THEN
      RAISE EXCEPTION 'زمان ارسال پاسخ به پایان رسیده است';
    END IF;
    IF v_room.current_game IN (4, 5) AND v_room.phase <> 'VOTING' THEN
      RAISE EXCEPTION 'هنوز زمان رأی‌گیری شروع نشده است';
    END IF;

    -- Server-side timer check (2s grace for mobile network latency)
    IF v_room.timer_ends_at IS NOT NULL AND NOW() > (v_room.timer_ends_at + INTERVAL '2 seconds') THEN
      RAISE EXCEPTION 'زمان پاسخگویی تمام شده است';
    END IF;

    -- Game 4: Active player cannot vote on self
    IF v_room.current_game = 4 AND v_room.active_player_id = p_player_id THEN
      RAISE EXCEPTION 'بازیکن نوبت نمی‌تواند به خودش رأی بدهد';
    END IF;

    -- Game 5: Anti-nepotism (active family members cannot rate)
    IF v_room.current_game = 5 AND v_room.active_family_id = v_player.family_id THEN
      RAISE EXCEPTION 'اعضای خانواده اجراکننده نمی‌توانند امتیاز بدهند';
    END IF;

    INSERT INTO public.submissions (room_id, round_key, player_id, payload)
    VALUES (p_room_id, v_round_key, p_player_id, COALESCE(p_payload, '{}'::JSONB))
    ON CONFLICT (room_id, round_key, player_id) DO NOTHING
    RETURNING id INTO v_inserted_id;

    IF v_inserted_id IS NULL THEN
      RETURN jsonb_build_object('ok', true, 'duplicate', true);
    END IF;

    RETURN jsonb_build_object('ok', true, 'duplicate', false, 'submission_id', v_inserted_id);
  ELSE
    RAISE EXCEPTION 'عملیات نامعتبر است: %', p_action;
  END IF;
END;
$$;

-- Atomic scoring & reveal for all 6 games
CREATE OR REPLACE FUNCTION public.finalize_round_scores(
  p_room_id UUID,
  p_host_token TEXT,
  p_params JSONB DEFAULT '{}'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_item public.game_items%ROWTYPE;
  v_round_key TEXT;
  v_correct_idx INT;
  v_correct_num NUMERIC;
  v_duration INT;
  v_dist JSONB := '[]'::JSONB;
  v_top_scorers JSONB := '[]'::JSONB;
  v_top_closest JSONB := '[]'::JSONB;
  v_result_meta JSONB := '{}'::JSONB;
  v_panto_result TEXT;
  v_panto_pts INT;
  v_total_votes INT := 0;
  v_yes_votes INT := 0;
  v_avg_rating NUMERIC := 0;
  v_joke_pts INT := 0;
  v_max_votes INT := 0;
  v_winners JSONB := '[]'::JSONB;
  v_winner_ids UUID[] := '{}'::UUID[];
  v_winners_count INT := 0;
  v_math_scorers JSONB := '[]'::JSONB;
  v_correct_count INT := 0;
  v_total_submitted INT := 0;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'اتاق پیدا نشد';
  END IF;
  IF v_room.host_token <> p_host_token THEN
    RAISE EXCEPTION 'دسترسی میزبان نامعتبر است';
  END IF;

  -- Prevent double-scoring if clicked twice
  IF COALESCE((v_room.round_meta->>'scored')::BOOLEAN, false) THEN
    RETURN jsonb_build_object('ok', true, 'already_scored', true, 'room', to_jsonb(v_room) - 'host_token');
  END IF;

  v_round_key := v_room.round_meta->>'round_key';

  IF v_room.current_item_id IS NOT NULL THEN
    SELECT * INTO v_item FROM public.game_items WHERE id = v_room.current_item_id;
  END IF;

  -- GAME 1: Mixed Quiz (+10 base + up to +5 speed bonus)
  IF v_room.current_game = 1 THEN
    v_correct_idx := COALESCE((v_item.content->>'correct_index')::INT, 0);
    v_duration := GREATEST(COALESCE((v_room.round_meta->>'duration_sec')::INT, 25), 1);

    WITH scored AS (
      SELECT
        s.id,
        s.player_id,
        CASE
          WHEN (s.payload->>'option_index')::INT = v_correct_idx THEN
            10 + GREATEST(0, LEAST(5, ROUND(
              (EXTRACT(EPOCH FROM (COALESCE(v_room.timer_ends_at, NOW()) - s.submitted_at)) / v_duration) * 5
            )::INT))
          ELSE 0
        END AS pts
      FROM public.submissions s
      WHERE s.room_id = p_room_id AND s.round_key = v_round_key
    ),
    upd_sub AS (
      UPDATE public.submissions s
      SET points_awarded = sc.pts
      FROM scored sc
      WHERE s.id = sc.id
      RETURNING sc.player_id, sc.pts
    )
    UPDATE public.players p
    SET score = p.score + u.pts
    FROM upd_sub u
    WHERE p.id = u.player_id AND u.pts > 0;

    SELECT jsonb_build_array(
      (SELECT COUNT(*) FROM public.submissions WHERE room_id = p_room_id AND round_key = v_round_key AND (payload->>'option_index')::INT = 0),
      (SELECT COUNT(*) FROM public.submissions WHERE room_id = p_room_id AND round_key = v_round_key AND (payload->>'option_index')::INT = 1),
      (SELECT COUNT(*) FROM public.submissions WHERE room_id = p_room_id AND round_key = v_round_key AND (payload->>'option_index')::INT = 2),
      (SELECT COUNT(*) FROM public.submissions WHERE room_id = p_room_id AND round_key = v_round_key AND (payload->>'option_index')::INT = 3)
    ) INTO v_dist;

    SELECT COALESCE(jsonb_agg(t), '[]'::JSONB)
    INTO v_top_scorers
    FROM (
      SELECT p.id AS player_id, p.name, s.points_awarded AS points
      FROM public.submissions s
      JOIN public.players p ON p.id = s.player_id
      WHERE s.room_id = p_room_id AND s.round_key = v_round_key AND s.points_awarded > 0
      ORDER BY s.points_awarded DESC, s.submitted_at ASC
      LIMIT 5
    ) t;

    v_result_meta := jsonb_build_object(
      'correct_index', v_correct_idx,
      'distribution', v_dist,
      'top_scorers', v_top_scorers,
      'scored', true
    );

  -- GAME 2: Closest Numeric Guess (Top 3 closest: +20, +15, +10 with ties)
  ELSIF v_room.current_game = 2 THEN
    v_correct_num := (v_item.content->>'correct_number')::NUMERIC;

    WITH ranked AS (
      SELECT
        s.id,
        s.player_id,
        (s.payload->>'guess')::NUMERIC AS guess,
        ABS((s.payload->>'guess')::NUMERIC - v_correct_num) AS diff,
        DENSE_RANK() OVER (ORDER BY ABS((s.payload->>'guess')::NUMERIC - v_correct_num) ASC) AS rnk
      FROM public.submissions s
      WHERE s.room_id = p_room_id
        AND s.round_key = v_round_key
        AND s.payload->>'guess' ~ '^-?[0-9]+(\.[0-9]+)?$'
    ),
    scored AS (
      SELECT
        id,
        player_id,
        CASE rnk WHEN 1 THEN 20 WHEN 2 THEN 15 WHEN 3 THEN 10 ELSE 0 END AS pts
      FROM ranked
    ),
    upd_sub AS (
      UPDATE public.submissions s
      SET points_awarded = sc.pts
      FROM scored sc
      WHERE s.id = sc.id
      RETURNING sc.player_id, sc.pts
    )
    UPDATE public.players p
    SET score = p.score + u.pts
    FROM upd_sub u
    WHERE p.id = u.player_id AND u.pts > 0;

    SELECT COALESCE(jsonb_agg(t), '[]'::JSONB)
    INTO v_top_closest
    FROM (
      SELECT
        p.id AS player_id,
        p.name,
        (s.payload->>'guess')::NUMERIC AS guess,
        ABS((s.payload->>'guess')::NUMERIC - v_correct_num) AS diff,
        s.points_awarded AS points
      FROM public.submissions s
      JOIN public.players p ON p.id = s.player_id
      WHERE s.room_id = p_room_id AND s.round_key = v_round_key AND s.points_awarded > 0
      ORDER BY diff ASC, s.submitted_at ASC
      LIMIT 6
    ) t;

    v_result_meta := jsonb_build_object(
      'correct_number', v_correct_num,
      'top_closest', v_top_closest,
      'scored', true
    );

  -- GAME 3: Smart Pantomime (difficulty pts to every family member + 5 bonus to actor)
  ELSIF v_room.current_game = 3 THEN
    v_panto_result := COALESCE(p_params->>'result', 'fail');
    v_panto_pts := COALESCE((v_room.round_meta->>'points')::INT, 10);

    IF v_panto_result = 'success' AND v_room.active_family_id IS NOT NULL THEN
      UPDATE public.players
      SET score = score + v_panto_pts
      WHERE room_id = p_room_id AND family_id = v_room.active_family_id;

      IF v_room.active_player_id IS NOT NULL THEN
        UPDATE public.players
        SET score = score + 5
        WHERE id = v_room.active_player_id AND room_id = p_room_id;
      END IF;
    END IF;

    v_result_meta := jsonb_build_object(
      'result', v_panto_result,
      'awarded_family_points', CASE WHEN v_panto_result = 'success' THEN v_panto_pts ELSE 0 END,
      'awarded_actor_bonus', CASE WHEN v_panto_result = 'success' THEN 5 ELSE 0 END,
      'scored', true
    );

  -- GAME 4: Oral Esm-Famil Bomb (> 50% yes -> +20 to active player)
  ELSIF v_room.current_game = 4 THEN
    SELECT
      COUNT(*),
      COUNT(*) FILTER (WHERE (payload->>'vote') = 'yes')
    INTO v_total_votes, v_yes_votes
    FROM public.submissions
    WHERE room_id = p_room_id AND round_key = v_round_key;

    IF v_total_votes > 0 AND v_yes_votes * 2 > v_total_votes AND v_room.active_player_id IS NOT NULL THEN
      UPDATE public.players
      SET score = score + 20
      WHERE id = v_room.active_player_id AND room_id = p_room_id;
    END IF;

    v_result_meta := jsonb_build_object(
      'total_votes', v_total_votes,
      'yes_votes', v_yes_votes,
      'no_votes', GREATEST(v_total_votes - v_yes_votes, 0),
      'passed', (v_total_votes > 0 AND v_yes_votes * 2 > v_total_votes),
      'awarded_points', CASE WHEN (v_total_votes > 0 AND v_yes_votes * 2 > v_total_votes) THEN 20 ELSE 0 END,
      'scored', true
    );

  -- GAME 5: Lucky Joke Sticker Rating (ROUND(AVG * 4) to performer)
  ELSIF v_room.current_game = 5 THEN
    SELECT
      COUNT(*),
      COALESCE(AVG((s.payload->>'rating')::NUMERIC), 0)
    INTO v_total_votes, v_avg_rating
    FROM public.submissions s
    JOIN public.players p ON p.id = s.player_id
    WHERE s.room_id = p_room_id
      AND s.round_key = v_round_key
      AND p.family_id <> v_room.active_family_id
      AND (s.payload->>'rating')::INT BETWEEN 1 AND 5;

    v_joke_pts := CASE WHEN v_total_votes > 0 THEN ROUND(v_avg_rating * 4)::INT ELSE 0 END;

    IF v_joke_pts > 0 AND v_room.active_player_id IS NOT NULL THEN
      UPDATE public.players
      SET score = score + v_joke_pts
      WHERE id = v_room.active_player_id AND room_id = p_room_id;
    END IF;

    SELECT jsonb_build_array(
      (SELECT COUNT(*) FROM public.submissions s WHERE s.room_id = p_room_id AND s.round_key = v_round_key AND (s.payload->>'rating')::INT = 1),
      (SELECT COUNT(*) FROM public.submissions s WHERE s.room_id = p_room_id AND s.round_key = v_round_key AND (s.payload->>'rating')::INT = 2),
      (SELECT COUNT(*) FROM public.submissions s WHERE s.room_id = p_room_id AND s.round_key = v_round_key AND (s.payload->>'rating')::INT = 3),
      (SELECT COUNT(*) FROM public.submissions s WHERE s.room_id = p_room_id AND s.round_key = v_round_key AND (s.payload->>'rating')::INT = 4),
      (SELECT COUNT(*) FROM public.submissions s WHERE s.room_id = p_room_id AND s.round_key = v_round_key AND (s.payload->>'rating')::INT = 5)
    ) INTO v_dist;

    v_result_meta := jsonb_build_object(
      'total_votes', v_total_votes,
      'avg_rating', ROUND(v_avg_rating, 2),
      'distribution', v_dist,
      'awarded_points', v_joke_pts,
      'scored', true
    );

  -- GAME 6: Who in This Room...? (majority voters earn +15)
  ELSIF v_room.current_game = 6 THEN
    SELECT COALESCE(MAX(cnt), 0) INTO v_max_votes
    FROM (
      SELECT (payload->>'target_player_id') AS tid, COUNT(*) AS cnt
      FROM public.submissions
      WHERE room_id = p_room_id AND round_key = v_round_key
      GROUP BY payload->>'target_player_id'
    ) counts;

    IF v_max_votes > 0 THEN
      SELECT
        COALESCE(array_agg(t.tid::UUID), '{}'::UUID[]),
        COALESCE(jsonb_agg(jsonb_build_object('player_id', p.id, 'name', p.name, 'votes', t.cnt)), '[]'::JSONB)
      INTO v_winner_ids, v_winners
      FROM (
        SELECT (payload->>'target_player_id') AS tid, COUNT(*) AS cnt
        FROM public.submissions
        WHERE room_id = p_room_id AND round_key = v_round_key
        GROUP BY payload->>'target_player_id'
        HAVING COUNT(*) = v_max_votes
      ) t
      JOIN public.players p ON p.id = t.tid::UUID;

      WITH upd_sub AS (
        UPDATE public.submissions s
        SET points_awarded = 15
        WHERE s.room_id = p_room_id
          AND s.round_key = v_round_key
          AND (s.payload->>'target_player_id')::UUID = ANY(v_winner_ids)
        RETURNING s.player_id
      )
      UPDATE public.players p
      SET score = p.score + 15
      FROM upd_sub u
      WHERE p.id = u.player_id;

      SELECT COUNT(*) INTO v_winners_count
      FROM public.submissions
      WHERE room_id = p_room_id AND round_key = v_round_key AND points_awarded = 15;
    END IF;

    v_result_meta := jsonb_build_object(
      'max_votes', v_max_votes,
      'winners', v_winners,
      'winner_ids', to_jsonb(v_winner_ids),
      'majority_voters_count', v_winners_count,
      'scored', true
    );

  -- GAME 7: Speed Math (15-second unique mental math per player)
  ELSIF v_room.current_game = 7 THEN
    v_duration := GREATEST(COALESCE((v_room.round_meta->>'duration_sec')::INT, 15), 1);

    WITH scored AS (
      SELECT
        s.id,
        s.player_id,
        CASE
          WHEN s.payload->>'answer' ~ '^-?[0-9]+$'
            AND (v_room.round_meta->'problems'->(s.player_id::TEXT)->>'answer') IS NOT NULL
            AND (s.payload->>'answer')::INT = (v_room.round_meta->'problems'->(s.player_id::TEXT)->>'answer')::INT
          THEN
            10 + GREATEST(0, LEAST(5, ROUND(
              (EXTRACT(EPOCH FROM (COALESCE(v_room.timer_ends_at, NOW()) - s.submitted_at)) / v_duration) * 5
            )::INT))
          ELSE 0
        END AS pts
      FROM public.submissions s
      WHERE s.room_id = p_room_id AND s.round_key = v_round_key
    ),
    upd_sub AS (
      UPDATE public.submissions s
      SET points_awarded = sc.pts
      FROM scored sc
      WHERE s.id = sc.id
      RETURNING sc.player_id, sc.pts
    )
    UPDATE public.players p
    SET score = p.score + u.pts
    FROM upd_sub u
    WHERE p.id = u.player_id AND u.pts > 0;

    SELECT COUNT(*) INTO v_total_submitted
    FROM public.submissions
    WHERE room_id = p_room_id AND round_key = v_round_key;

    SELECT COUNT(*) INTO v_correct_count
    FROM public.submissions
    WHERE room_id = p_room_id AND round_key = v_round_key AND points_awarded > 0;

    SELECT COALESCE(jsonb_agg(t), '[]'::JSONB)
    INTO v_math_scorers
    FROM (
      SELECT
        p.id AS player_id,
        p.name,
        v_room.round_meta->'problems'->(p.id::TEXT)->>'expr' AS expr,
        (v_room.round_meta->'problems'->(p.id::TEXT)->>'answer')::INT AS answer,
        s.points_awarded AS points
      FROM public.submissions s
      JOIN public.players p ON p.id = s.player_id
      WHERE s.room_id = p_room_id AND s.round_key = v_round_key AND s.points_awarded > 0
      ORDER BY s.points_awarded DESC, s.submitted_at ASC
      LIMIT 8
    ) t;

    v_result_meta := jsonb_build_object(
      'speed_math_scorers', v_math_scorers,
      'correct_count', v_correct_count,
      'total_submitted', v_total_submitted,
      'scored', true
    );
  END IF;

  UPDATE public.rooms
  SET phase = 'REVEAL',
      timer_ends_at = NULL,
      round_meta = COALESCE(round_meta, '{}'::JSONB) || v_result_meta,
      updated_at = NOW()
  WHERE id = p_room_id
  RETURNING * INTO v_room;

  RETURN jsonb_build_object('ok', true, 'room', to_jsonb(v_room) - 'host_token');
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Persian Seed Data Function (Idempotent)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.seed_default_game_items()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing INT;
BEGIN
  SELECT COUNT(*) INTO v_existing FROM public.game_items;
  IF v_existing > 0 THEN
    RETURN 0;
  END IF;

  INSERT INTO public.game_items (game_type, category, difficulty, content, is_active) VALUES
  -- Game 1: Math / Logic (4 items)
  (1, 'math', 'easy', '{"question":"اگر ۳ تا سیب از یک سبد ۷ تایی بردارید، الان شما چند تا سیب دارید؟","options":["۳ تا","۴ تا","۷ تا","هیچ‌کدام"],"correct_index":0,"duration_sec":25}'::JSONB, TRUE),
  (1, 'math', 'medium', '{"question":"حاصل عبارت (۸ × ۶) − (۱۰ ÷ ۲) چند می‌شود؟","options":["۳۸","۴۳","۴۵","۴۱"],"correct_index":1,"duration_sec":25}'::JSONB, TRUE),
  (1, 'math', 'easy', '{"question":"ساعت دیواری ساعت ۳ را نشان می‌دهد. زاویه بین عقربه ساعت‌شمار و دقیقه‌شمار چند درجه است؟","options":["۴۵ درجه","۶۰ درجه","۹۰ درجه","۱۲۰ درجه"],"correct_index":2,"duration_sec":25}'::JSONB, TRUE),
  (1, 'math', 'medium', '{"question":"عدد بعدی این الگو چیست؟ ۲، ۵، ۱۰، ۱۷، ۲۶، ...","options":["۳۵","۳۶","۳۷","۳۹"],"correct_index":2,"duration_sec":25}'::JSONB, TRUE),

  -- Game 1: Emoji Proverbs (4 items)
  (1, 'proverb', 'easy', '{"question":"این ایموجی‌ها اشاره به کدام ضرب‌المثل ایرانی دارد؟  🐭 + 🐱 + 💃","options":["موش و گربه رفیق شدند","گربه نبود موش‌ها رقصیدند","از هر دست بدی از همون دست می‌گیری","کوزه گر از کوزه شکسته آب می‌خوره"],"correct_index":1,"duration_sec":25}'::JSONB, TRUE),
  (1, 'proverb', 'easy', '{"question":"این ضرب‌المثل چیست؟  💧 + 💧 + 🌊","options":["آب که یکجا بمونه می‌گنده","قطره قطره جمع گردد وانگهی دریا شود","ماهی رو هر وقت از آب بگیری تازه‌ست","چاه مکن بهر کسی"],"correct_index":1,"duration_sec":25}'::JSONB, TRUE),
  (1, 'proverb', 'medium', '{"question":"کدام ضرب‌المثل است؟  🐔 + 🥚 + ❓","options":["جوجه رو آخر پاییز می‌شمارند","از تو حرکت از خدا برکت","سالی که نکوست از بهارش پیداست","مرغ همسایه غازه"],"correct_index":0,"duration_sec":25}'::JSONB, TRUE),
  (1, 'proverb', 'medium', '{"question":"این ایموجی‌ها کدام ضرب‌المثل هستند؟  🐍 + 😨 + 🪢","options":["مار از پونه بدش میاد","مارگزیده از ریسمان سیاه و سفید می‌ترسد","تا نباشد چیزکی مردم نگویند چیزها","کلاغ به خونه خودش نرسید"],"correct_index":1,"duration_sec":25}'::JSONB, TRUE),

  -- Game 1: Iranian Nostalgia (4 items)
  (1, 'nostalgia', 'easy', '{"question":"نام پسر عمه معروف در مجموعه «کلاه‌قرمزی» چیست؟","options":["فامیل دور","پسرخاله‌جان","پسرعمه‌زا","آقای همساده"],"correct_index":2,"duration_sec":25}'::JSONB, TRUE),
  (1, 'nostalgia', 'easy', '{"question":"شخصیت اصلی کارتون قدیمی «پسر شجاع» چه حیوانی بود؟","options":["خرگوش","سنجاب","سگ آبی (بیدستر)","روباه"],"correct_index":2,"duration_sec":25}'::JSONB, TRUE),
  (1, 'nostalgia', 'medium', '{"question":"در سریال خاطره‌انگیز «پایتخت»، شغل اصلی نقی معمولی در فصل اول چه بود؟","options":["راننده کامیون","گچ‌کار","نقاش ساختمان","تعمیرکار کولر"],"correct_index":1,"duration_sec":25}'::JSONB, TRUE),
  (1, 'nostalgia', 'medium', '{"question":"در برنامه کودک خاطره‌انگیز «فیتیله‌ای‌ها» چند عمو بازی می‌کردند؟","options":["۲ عمو","۳ عمو","۴ عمو","۵ عمو"],"correct_index":1,"duration_sec":25}'::JSONB, TRUE),

  -- Game 2: Closest Numeric Guess (6 items)
  (2, 'general', 'easy', '{"question":"فاصله هوایی تقریبی تهران تا مشهد چند کیلومتر است؟","correct_number":740,"unit":"کیلومتر","duration_sec":25}'::JSONB, TRUE),
  (2, 'general', 'easy', '{"question":"ارتفاع برج میلاد تهران چند متر است؟","correct_number":435,"unit":"متر","duration_sec":25}'::JSONB, TRUE),
  (2, 'general', 'medium', '{"question":"یک سال خورشیدی معمولی چند ساعت دارد؟","correct_number":8760,"unit":"ساعت","duration_sec":25}'::JSONB, TRUE),
  (2, 'general', 'medium', '{"question":"طول پل خواجوی اصفهان تقریباً چند متر است؟","correct_number":133,"unit":"متر","duration_sec":25}'::JSONB, TRUE),
  (2, 'general', 'easy', '{"question":"سریال «پایتخت» (فصل ۱ تا ۶) روی هم چند قسمت داشته است؟","correct_number":91,"unit":"قسمت","duration_sec":25}'::JSONB, TRUE),
  (2, 'general', 'hard', '{"question":"قله دماوند چند متر ارتفاع دارد؟","correct_number":5610,"unit":"متر","duration_sec":25}'::JSONB, TRUE),

  -- Game 3: Smart Pantomime (18 items across 3 difficulties)
  (3, 'general', 'easy', '{"word":"آب‌هویج بستنی"}'::JSONB, TRUE),
  (3, 'general', 'easy', '{"word":"عکاسی سلفی"}'::JSONB, TRUE),
  (3, 'general', 'easy', '{"word":"چایی ریختن"}'::JSONB, TRUE),
  (3, 'general', 'easy', '{"word":"دندانپزشکی"}'::JSONB, TRUE),
  (3, 'general', 'easy', '{"word":"راننده تاکسی"}'::JSONB, TRUE),
  (3, 'general', 'easy', '{"word":"خوابیدن روی مبل"}'::JSONB, TRUE),

  (3, 'general', 'medium', '{"word":"پنچرگیری ماشین"}'::JSONB, TRUE),
  (3, 'general', 'medium', '{"word":"چانه‌زدن توی بازار"}'::JSONB, TRUE),
  (3, 'general', 'medium', '{"word":"تعارف سر ناهار"}'::JSONB, TRUE),
  (3, 'general', 'medium', '{"word":"سیزده‌بدر در پارک"}'::JSONB, TRUE),
  (3, 'general', 'medium', '{"word":"پیدا کردن جای پارک"}'::JSONB, TRUE),
  (3, 'general', 'medium', '{"word":"سفر با قطار شبانه"}'::JSONB, TRUE),

  (3, 'general', 'hard', '{"word":"مهمان‌نوازی با چای لب‌سوز"}'::JSONB, TRUE),
  (3, 'general', 'hard', '{"word":"ترافیک شب عید"}'::JSONB, TRUE),
  (3, 'general', 'hard', '{"word":"قطعی برق وسط تابستان"}'::JSONB, TRUE),
  (3, 'general', 'hard', '{"word":"گشتن دنبال کنترل تلویزیون"}'::JSONB, TRUE),
  (3, 'general', 'hard', '{"word":"رژیم گرفتن از شنبه"}'::JSONB, TRUE),
  (3, 'general', 'hard', '{"word":"خراب شدن آسانسور"}'::JSONB, TRUE),

  -- Game 4: Oral Esm-Famil Bomb (12 items)
  (4, 'esm_famil', 'easy', '{"letter":"ق","category":"غذای ایرانی","required_count":3}'::JSONB, TRUE),
  (4, 'esm_famil', 'easy', '{"letter":"س","category":"شهر ایران","required_count":3}'::JSONB, TRUE),
  (4, 'esm_famil', 'easy', '{"letter":"م","category":"اسم پسر","required_count":4}'::JSONB, TRUE),
  (4, 'esm_famil', 'easy', '{"letter":"ش","category":"میوه یا خوراکی","required_count":3}'::JSONB, TRUE),
  (4, 'esm_famil', 'medium', '{"letter":"پ","category":"وسیله داخل آشپزخانه","required_count":3}'::JSONB, TRUE),
  (4, 'esm_famil', 'easy', '{"letter":"ن","category":"اسم دختر","required_count":4}'::JSONB, TRUE),
  (4, 'esm_famil', 'medium', '{"letter":"ب","category":"حیوان","required_count":4}'::JSONB, TRUE),
  (4, 'esm_famil', 'medium', '{"letter":"ک","category":"شغل","required_count":3}'::JSONB, TRUE),
  (4, 'esm_famil', 'easy', '{"letter":"ت","category":"کشور دنیا","required_count":3}'::JSONB, TRUE),
  (4, 'esm_famil', 'medium', '{"letter":"خ","category":"رنگ یا صفت","required_count":3}'::JSONB, TRUE),
  (4, 'esm_famil', 'medium', '{"letter":"ر","category":"شهر یا استان ایران","required_count":3}'::JSONB, TRUE),
  (4, 'esm_famil', 'easy', '{"letter":"د","category":"ورزش یا بازی","required_count":3}'::JSONB, TRUE),

  -- Game 5: Lucky Joke (12 clean, family-friendly Persian jokes)
  (5, 'joke', 'easy', '{"joke_text":"دکتر به مریض گفت: تو باید روزی ۳ کیلومتر پیاده‌روی کنی. مریض یک هفته بعد زنگ زد گفت: آقای دکتر الان نزدیک قم هستم، ادامه بدم یا برگردم؟"}'::JSONB, TRUE),
  (5, 'joke', 'easy', '{"joke_text":"مادر به پسرش گفت: چرا نمراتت انقدر کم شده؟ پسره گفت: مامان تقصیر منه که نیست، این معلما همه‌ش از چیزایی سوال میارن که من بلد نیستم!"}'::JSONB, TRUE),
  (5, 'joke', 'easy', '{"joke_text":"به یکی گفتن با «دوماد» جمله بساز. گفت: دیروز دوماد به خونمون اومد. گفتن آفرین حالا با «عروس»! گفت: اونم با دوماد اومد."}'::JSONB, TRUE),
  (5, 'joke', 'easy', '{"joke_text":"مشتری به گارسون: این چه چاییه؟ هم سرده هم بی‌رنگ! گارسون: قربان ما بهش می‌گیم چای رژیمی، هم رنگ نداره هم دل‌درد نمیاره!"}'::JSONB, TRUE),
  (5, 'joke', 'easy', '{"joke_text":"یک روز رفتم کفش بخرم، فروشنده گفت این مدل اصلاً پا رو نمی‌زنه. اومدم خونه دیدم راست می‌گفت، پا رو گاز می‌گیره!"}'::JSONB, TRUE),
  (5, 'joke', 'easy', '{"joke_text":"بابام وقتی وای‌فای قطع می‌شه: بچه‌ها خوبه یکم دور هم بشینیم صحبت کنیم. پنج دقیقه بعد خودش: پس این اینترنت کی میاد؟!"}'::JSONB, TRUE),
  (5, 'joke', 'easy', '{"joke_text":"آدم وقتی تو جمع عطسه می‌کنه و همه می‌گن «عافیت باشه»، حس می‌کنه یک لحظه رئیس‌جمهور شده!"}'::JSONB, TRUE),
  (5, 'joke', 'easy', '{"joke_text":"تو مهمونی ایرانی: شام آماده‌ست بیاین سر سفره. ده دقیقه بعد: اینا همه‌ش تعارفه، هنوز برنج دم نکشیده!"}'::JSONB, TRUE),
  (5, 'joke', 'easy', '{"joke_text":"از دوستم پرسیدم: رمز وای‌فایتون چیه؟ گفت: یادم رفت، فقط اول چایی بخور. دیدم اسمش بود «avalchayibokhor»!"}'::JSONB, TRUE),
  (5, 'joke', 'easy', '{"joke_text":"معلم گفت: اگر ۶ تا شکلات داشته باشی و دوستت ۲ تاشو برداره چی می‌مونه؟ شاگرد گفت: آقا یه دعوای اساسی!"}'::JSONB, TRUE),
  (5, 'joke', 'easy', '{"joke_text":"هیچ‌وقت تو خونه ایرانی دنبال پیچ‌گوشتی نگرد. یا تو کابینت زیر سینکه یا اصلاً باهاش در رب رو باز کردن!"}'::JSONB, TRUE),
  (5, 'joke', 'easy', '{"joke_text":"مادربزرگم گوشی هوشمند خرید، اولین چیزی که از من پرسید این بود: پس کجای این می‌تونم زیر قابلمه‌ای بذارم؟"}'::JSONB, TRUE),

  -- Game 6: Who in This Room...? (8 items)
  (6, 'finale', 'easy', '{"question":"کی توی این جمع اگه بریم سفر، بیشتر از همه غر می‌زنه؟","duration_sec":25}'::JSONB, TRUE),
  (6, 'finale', 'easy', '{"question":"کی توی این جمع همیشه با تاخیر می‌رسه مهمونی؟","duration_sec":25}'::JSONB, TRUE),
  (6, 'finale', 'easy', '{"question":"کی توی این جمع بهترین آشپز و خوش‌سلیقه‌ترین میزبان هست؟","duration_sec":25}'::JSONB, TRUE),
  (6, 'finale', 'easy', '{"question":"کی توی این جمع اگه یک میلیون برنده بشه، زودتر از همه خرجش می‌کنه؟","duration_sec":25}'::JSONB, TRUE),
  (6, 'finale', 'easy', '{"question":"کی توی این جمع از همه‌ی بقیه بیشتر به گوشیش چسبیده؟","duration_sec":25}'::JSONB, TRUE),
  (6, 'finale', 'easy', '{"question":"کی توی این جمع بهترین خاطره و داستان‌های خنده‌دار رو تعریف می‌کنه؟","duration_sec":25}'::JSONB, TRUE),
  (6, 'finale', 'easy', '{"question":"کی توی این جمع اگه تو یه جزیره گیر بیفتیم، از همه بهتر برامون نقشه نجات می‌کشه؟","duration_sec":25}'::JSONB, TRUE),
  (6, 'finale', 'easy', '{"question":"کی توی این جمع همیشه کنترل تلویزیون رو در اختیار می‌گیره؟","duration_sec":25}'::JSONB, TRUE);

  RETURN 68;
END;
$$;

-- Run seed idempotently on first install
SELECT public.seed_default_game_items();

-- ----------------------------------------------------------------------------
-- 6. Function Execution Grants
-- ----------------------------------------------------------------------------

GRANT EXECUTE ON FUNCTION public.get_server_time() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_room(TEXT[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.manage_family(UUID, TEXT, TEXT, TEXT, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_room_by_code(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.join_room(TEXT, TEXT, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_host(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.host_advance_state(UUID, TEXT, TEXT, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_action(UUID, UUID, TEXT, TEXT, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_round_scores(UUID, TEXT, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.seed_default_game_items() TO authenticated;
