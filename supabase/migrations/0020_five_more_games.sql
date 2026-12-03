-- Five more games: Five in a Row, Draw & Guess, Two Truths and a Lie, Deep Talk, and Word Race
-- (a puzzle race: the score sent is tries × 100000 + seconds, so lower still wins).

alter table public.games drop constraint games_kind_check;
alter table public.games add constraint games_kind_check check (kind in (
  'tictactoe', 'connect4', 'rps', 'thisorthat',
  'mostlikely', 'knowme', 'truthordare', 'memory',
  'dots', 'wyr', 'neverhave',
  'hearts', 'balance', 'trail', 'sudoku',
  'gomoku', 'draw', 'twotruths', 'deeptalk', 'wordrace'
));

-- Hidden picks now also carry puzzle times: seconds as text, or 'gave' for giving up.
-- Both times are revealed together once you've both finished.
create or replace function public.play_pick()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  g       public.games;
  other   uuid;
  theirs  text;
  st      jsonb;
  target  integer;
  mine_n  integer;
  their_n integer;
  outcome integer;
  matches integer;
  total   integer;
  done    boolean := false;
  win     uuid := null;
  puzzle  boolean;
begin
  -- Lock the game so two picks arriving together are handled one after the other.
  select * into g from public.games where id = new.game_id for update;
  if g.id is null or g.household_id <> new.household_id then raise exception 'No such game'; end if;
  if g.status <> 'active' then raise exception 'This game is over'; end if;
  puzzle := g.kind in ('hearts', 'balance', 'trail', 'sudoku', 'wordrace');
  if g.kind not in ('rps', 'thisorthat', 'mostlikely', 'knowme', 'wyr', 'neverhave') and not puzzle then
    raise exception 'Not a pick game';
  end if;
  if new.user_id not in (g.created_by, g.opponent) then raise exception 'Not your game'; end if;
  if new.round <> g.round then raise exception 'That round is over'; end if;
  if (g.kind = 'rps' and new.pick not in ('rock', 'paper', 'scissors'))
     or (puzzle and new.pick !~ '^([1-9][0-9]{0,5}|gave)$')
     or (g.kind <> 'rps' and not puzzle and new.pick not in ('a', 'b')) then
    raise exception 'Not a valid pick';
  end if;

  other := case when new.user_id = g.created_by then g.opponent else g.created_by end;
  select p.pick into theirs from public.game_picks p
    where p.game_id = g.id and p.user_id = other and p.round = g.round;

  if theirs is null then
    update public.games set state = g.state || jsonb_build_object('picked', jsonb_build_array(new.user_id))
      where id = g.id;
    return new;
  end if;

  st := g.state || jsonb_build_object(
    'picked', '[]'::jsonb,
    'rounds', coalesce(g.state->'rounds', '[]'::jsonb)
              || jsonb_build_array(jsonb_build_object(new.user_id::text, new.pick, other::text, theirs)));

  if g.kind = 'rps' then
    outcome := case
      when new.pick = theirs then 0
      when (new.pick = 'rock' and theirs = 'scissors') or (new.pick = 'scissors' and theirs = 'paper')
        or (new.pick = 'paper' and theirs = 'rock') then 1
      else -1 end;
    mine_n := coalesce((g.state->'score'->>new.user_id::text)::integer, 0) + (outcome = 1)::integer;
    their_n := coalesce((g.state->'score'->>other::text)::integer, 0) + (outcome = -1)::integer;
    st := st || jsonb_build_object('score', jsonb_build_object(new.user_id::text, mine_n, other::text, their_n));
    target := coalesce((g.state->>'target')::integer, 3);
    if mine_n >= target then done := true; win := new.user_id;
    elsif their_n >= target then done := true; win := other;
    end if;
  elsif puzzle then
    -- One round: the faster time wins; giving up loses to any time.
    done := true;
    if new.pick = 'gave' and theirs = 'gave' then win := null;
    elsif new.pick = 'gave' then win := other;
    elsif theirs = 'gave' then win := new.user_id;
    elsif new.pick::integer < theirs::integer then win := new.user_id;
    elsif theirs::integer < new.pick::integer then win := other;
    end if;
  else
    matches := coalesce((g.state->>'matches')::integer, 0) + (new.pick = theirs)::integer;
    st := st || jsonb_build_object('matches', matches);
    total := coalesce(jsonb_array_length(g.state->'questions'), 10);
    done := g.round >= total;
  end if;

  update public.games
    set state = st,
        round = case when done then g.round else g.round + 1 end,
        status = case when done then 'done' else 'active' end,
        winner = win
    where id = g.id;
  return new;
end;
$$;

-- Ending early: just-for-fun games have no winner; a puzzle race goes to whoever already
-- finished it (if anyone did); everything else goes to the other player.
create or replace function public.end_game(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g        public.games;
  me       uuid := (select auth.uid());
  finisher uuid;
  times    jsonb;
begin
  select * into g from public.games where id = p_game for update;
  if g.id is null or me is null or me not in (g.created_by, g.opponent) then
    raise exception 'Not your game';
  end if;
  if g.status <> 'active' then
    return;
  end if;
  if g.kind in ('hearts', 'balance', 'trail', 'sudoku', 'wordrace') then
    select p.user_id, jsonb_build_object(p.user_id::text, p.pick) into finisher, times
      from public.game_picks p
      where p.game_id = g.id and p.round = 1
      limit 1;
    update public.games
      set status = 'done',
          winner = case when finisher is not null and times->>finisher::text <> 'gave' then finisher end,
          state = g.state || jsonb_build_object('ended_by', me, 'picked', '[]'::jsonb,
                                                'rounds', case when times is null then '[]'::jsonb else jsonb_build_array(times) end)
      where id = p_game;
    return;
  end if;
  update public.games
    set status = 'done',
        turn = null,
        winner = case when g.kind in ('thisorthat', 'mostlikely', 'knowme', 'truthordare', 'wyr', 'neverhave', 'twotruths', 'draw', 'deeptalk') then null
                      when me = g.created_by then g.opponent else g.created_by end,
        state = g.state || jsonb_build_object('ended_by', me)
    where id = p_game;
end;
$$;
