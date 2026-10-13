CREATE OR REPLACE FUNCTION public.get_admin_analytics(_days integer)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;
  IF _days NOT IN (7, 30, 90) THEN
    RAISE EXCEPTION 'Unsupported analytics range';
  END IF;

  SELECT jsonb_build_object(
    'visits', (SELECT count(DISTINCT session_id)::integer FROM public.analytics_pageviews WHERE path <> '/developer-analytics' AND visited_at >= now() - make_interval(days => _days)),
    'pageViews', (SELECT count(*)::integer FROM public.analytics_pageviews WHERE path <> '/developer-analytics' AND visited_at >= now() - make_interval(days => _days)),
    'daily', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('date', to_char(days.day, 'YYYY-MM-DD'), 'visits', coalesce(v.visits, 0), 'pageViews', coalesce(p.page_views, 0)) ORDER BY days.day), '[]'::jsonb)
      FROM generate_series((current_date - (_days - 1))::timestamp, current_date::timestamp, interval '1 day') AS days(day)
      LEFT JOIN (
        SELECT (visited_at AT TIME ZONE 'UTC')::date AS visit_day, count(DISTINCT session_id)::integer AS visits
        FROM public.analytics_pageviews WHERE path <> '/developer-analytics' AND visited_at >= now() - make_interval(days => _days)
        GROUP BY (visited_at AT TIME ZONE 'UTC')::date
      ) v ON v.visit_day = days.day::date
      LEFT JOIN (
        SELECT (visited_at AT TIME ZONE 'UTC')::date AS visit_day, count(*)::integer AS page_views
        FROM public.analytics_pageviews WHERE path <> '/developer-analytics' AND visited_at >= now() - make_interval(days => _days)
        GROUP BY (visited_at AT TIME ZONE 'UTC')::date
      ) p ON p.visit_day = days.day::date
    ),
    'topPages', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('label', page.path, 'value', page.page_views) ORDER BY page.page_views DESC), '[]'::jsonb)
      FROM (
        SELECT path, count(*)::integer AS page_views FROM public.analytics_pageviews
        WHERE path <> '/developer-analytics' AND visited_at >= now() - make_interval(days => _days)
        GROUP BY path ORDER BY page_views DESC, path LIMIT 10
      ) page
    ),
    'sources', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('label', source.label, 'value', source.visits) ORDER BY source.visits DESC), '[]'::jsonb)
      FROM (
        SELECT referrer_host AS label, count(DISTINCT session_id)::integer AS visits FROM public.analytics_pageviews
        WHERE path <> '/developer-analytics' AND visited_at >= now() - make_interval(days => _days)
        GROUP BY referrer_host ORDER BY visits DESC, label LIMIT 10
      ) source
    )
  ) INTO result;

  RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.get_admin_analytics(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_analytics(integer) TO authenticated;