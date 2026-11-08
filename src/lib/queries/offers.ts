/**
 * Offer reads.
 *
 * Teammates: put read-only queries for public.offers here.
 * The route is not a column on offers. Join public.trips on trip_id
 * and read origin_city and destination_city.
 * The carrier name is public.profiles.full_name via carrier_id.
 * Paginate lists with .range() — 20 rows per page.
 */
