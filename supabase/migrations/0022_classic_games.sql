-- Five classic games (Ludo, Snakes & Ladders, Hangman, Sea Battle, Checkers), all turn-based,
-- so they use the existing "move on your turn" rule. Trail, Mini Sudoku and Word Race are taken
-- out of the app: their old kinds stay allowed so finished games (and the scoreboard) keep working,
-- but the app no longer starts them.

alter table public.games drop constraint games_kind_check;
alter table public.games add constraint games_kind_check check (kind in (
  'tictactoe', 'connect4', 'rps', 'thisorthat',
  'mostlikely', 'knowme', 'truthordare', 'memory',
  'dots', 'wyr', 'neverhave',
  'hearts', 'balance', 'trail', 'sudoku',
  'gomoku', 'draw', 'twotruths', 'deeptalk', 'wordrace',
  'ludo', 'snakes', 'hangman', 'battleship', 'checkers'
));

-- No new games of the retired kinds.
create or replace function public.games_no_retired()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.kind in ('trail', 'sudoku', 'wordrace') then
    raise exception 'That game has been taken out of Weee';
  end if;
  return new;
end;
$$;
revoke execute on function public.games_no_retired() from public, anon, authenticated;
create trigger games_no_retired before insert on public.games
  for each row execute function public.games_no_retired();
