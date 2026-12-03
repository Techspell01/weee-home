-- Countdowns (with Shopping and Money) were taken out of the app, so stop the daily
-- countdown notifications. The countdowns table and its rows stay: an anniversary
-- countdown can still set "days together" on Plans. Nothing is deleted.
select cron.unschedule(jobid) from cron.job where jobname = 'weee-countdowns';
