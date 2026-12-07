-- =============================================================================
-- Lifecycle notifications: the evening likes roundup, "your turn" reminders, the morning picks push
-- and catch-up emails for members who drift away. Built to lift D7/D30 retention without spam:
--
--   * Every member's clock is their city's time zone (America/Chicago when we don't know it).
--   * Quiet hours: nothing goes out between 22:00 and 08:00 local time.
--   * At most 3 non-message pushes a day per member, counting match, like and star pushes too.
--   * At most one roundup email a day (likes roundup or catch-up) and one "your turn" nudge a day.
--   * Each kind has its own switch (public.lifecycle_preferences, default on), every lifecycle email
--     has a one-click unsubscribe for its switch, and the existing push/email preferences still apply.
--   * Only active members (never onboarding, paused, suspended, banned or deleted accounts).
--   * A deterministic 7% holdout (md5 of user id || 'lifecycle') gets none of it. Their would-be sends
--     are logged with status 'holdout' at the same moment, so lift is measured like for like
--     (public.admin_lifecycle_report).
--
-- Flow: pg_cron calls /api/cron/lifecycle every 5 minutes with the same Vault secrets as the email
-- worker. The route claims due sends (public.claim_lifecycle_sends picks, logs and returns them in one
-- transaction; unique (kind, ref) makes every send idempotent), delivers them by push or email, and
-- reports each result (public.finish_lifecycle_send).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Local time. Cities carry no time zone, so each one gets an IANA zone:
--   US, Canada, Australia: by state or province, with the split states divided by longitude;
--   everywhere else: the nearest zone of the same country in IANA's zone.tab (tzdata 2026e, public domain);
--   a country zone.tab doesn't list: solar time from the longitude.
-- -----------------------------------------------------------------------------
create table private.tz_zones (
  country_code text not null,
  tz text not null,
  lat double precision not null,
  lng double precision not null,
  primary key (country_code, tz)
);

insert into private.tz_zones (country_code, tz, lat, lng) values
  ('AD', 'Europe/Andorra', 42.5, 1.52), ('AE', 'Asia/Dubai', 25.3, 55.3), ('AF', 'Asia/Kabul', 34.52, 69.2), ('AG', 'America/Antigua', 17.05, -61.8),
  ('AI', 'America/Anguilla', 18.2, -63.07), ('AL', 'Europe/Tirane', 41.33, 19.83), ('AM', 'Asia/Yerevan', 40.18, 44.5), ('AO', 'Africa/Luanda', -8.8, 13.23),
  ('AR', 'America/Argentina/Buenos_Aires', -34.6, -58.45), ('AR', 'America/Argentina/Catamarca', -28.47, -65.78), ('AR', 'America/Argentina/Cordoba', -31.4, -64.18), ('AR', 'America/Argentina/Jujuy', -24.18, -65.3),
  ('AR', 'America/Argentina/La_Rioja', -29.43, -66.85), ('AR', 'America/Argentina/Mendoza', -32.88, -68.82), ('AR', 'America/Argentina/Rio_Gallegos', -51.63, -69.22), ('AR', 'America/Argentina/Salta', -24.78, -65.42),
  ('AR', 'America/Argentina/San_Juan', -31.53, -68.52), ('AR', 'America/Argentina/San_Luis', -33.32, -66.35), ('AR', 'America/Argentina/Tucuman', -26.82, -65.22), ('AR', 'America/Argentina/Ushuaia', -54.8, -68.3),
  ('AS', 'Pacific/Pago_Pago', -14.27, -170.7), ('AT', 'Europe/Vienna', 48.22, 16.33), ('AW', 'America/Aruba', 12.5, -69.97), ('AX', 'Europe/Mariehamn', 60.1, 19.95),
  ('AZ', 'Asia/Baku', 40.38, 49.85), ('BA', 'Europe/Sarajevo', 43.87, 18.42), ('BB', 'America/Barbados', 13.1, -59.62), ('BD', 'Asia/Dhaka', 23.72, 90.42),
  ('BE', 'Europe/Brussels', 50.83, 4.33), ('BF', 'Africa/Ouagadougou', 12.37, -1.52), ('BG', 'Europe/Sofia', 42.68, 23.32), ('BH', 'Asia/Bahrain', 26.38, 50.58),
  ('BI', 'Africa/Bujumbura', -3.38, 29.37), ('BJ', 'Africa/Porto-Novo', 6.48, 2.62), ('BL', 'America/St_Barthelemy', 17.88, -62.85), ('BM', 'Atlantic/Bermuda', 32.28, -64.77),
  ('BN', 'Asia/Brunei', 4.93, 114.92), ('BO', 'America/La_Paz', -16.5, -68.15), ('BQ', 'America/Kralendijk', 12.15, -68.28), ('BR', 'America/Araguaina', -7.2, -48.2),
  ('BR', 'America/Bahia', -12.98, -38.52), ('BR', 'America/Belem', -1.45, -48.48), ('BR', 'America/Boa_Vista', 2.82, -60.67), ('BR', 'America/Campo_Grande', -20.45, -54.62),
  ('BR', 'America/Cuiaba', -15.58, -56.08), ('BR', 'America/Eirunepe', -6.67, -69.87), ('BR', 'America/Fortaleza', -3.72, -38.5), ('BR', 'America/Maceio', -9.67, -35.72),
  ('BR', 'America/Manaus', -3.13, -60.02), ('BR', 'America/Noronha', -3.85, -32.42), ('BR', 'America/Porto_Velho', -8.77, -63.9), ('BR', 'America/Recife', -8.05, -34.9),
  ('BR', 'America/Rio_Branco', -9.97, -67.8), ('BR', 'America/Santarem', -2.43, -54.87), ('BR', 'America/Sao_Paulo', -23.53, -46.62), ('BS', 'America/Nassau', 25.08, -77.35),
  ('BT', 'Asia/Thimphu', 27.47, 89.65), ('BW', 'Africa/Gaborone', -24.65, 25.92), ('BY', 'Europe/Minsk', 53.9, 27.57), ('BZ', 'America/Belize', 17.5, -88.2),
  ('CC', 'Indian/Cocos', -12.17, 96.92), ('CD', 'Africa/Kinshasa', -4.3, 15.3), ('CD', 'Africa/Lubumbashi', -11.67, 27.47), ('CF', 'Africa/Bangui', 4.37, 18.58),
  ('CG', 'Africa/Brazzaville', -4.27, 15.28), ('CH', 'Europe/Zurich', 47.38, 8.53), ('CI', 'Africa/Abidjan', 5.32, -4.03), ('CK', 'Pacific/Rarotonga', -21.23, -159.77),
  ('CL', 'America/Coyhaique', -45.57, -72.07), ('CL', 'America/Punta_Arenas', -53.15, -70.92), ('CL', 'America/Santiago', -33.45, -70.67), ('CL', 'Pacific/Easter', -27.15, -109.43),
  ('CM', 'Africa/Douala', 4.05, 9.7), ('CN', 'Asia/Shanghai', 31.23, 121.47), ('CN', 'Asia/Urumqi', 43.8, 87.58), ('CO', 'America/Bogota', 4.6, -74.08),
  ('CR', 'America/Costa_Rica', 9.93, -84.08), ('CU', 'America/Havana', 23.13, -82.37), ('CV', 'Atlantic/Cape_Verde', 14.92, -23.52), ('CW', 'America/Curacao', 12.18, -69.0),
  ('CX', 'Indian/Christmas', -10.42, 105.72), ('CY', 'Asia/Famagusta', 35.12, 33.95), ('CY', 'Asia/Nicosia', 35.17, 33.37), ('CZ', 'Europe/Prague', 50.08, 14.43),
  ('DE', 'Europe/Berlin', 52.5, 13.37), ('DE', 'Europe/Busingen', 47.7, 8.68), ('DJ', 'Africa/Djibouti', 11.6, 43.15), ('DK', 'Europe/Copenhagen', 55.67, 12.58),
  ('DM', 'America/Dominica', 15.3, -61.4), ('DO', 'America/Santo_Domingo', 18.47, -69.9), ('DZ', 'Africa/Algiers', 36.78, 3.05), ('EC', 'America/Guayaquil', -2.17, -79.83),
  ('EC', 'Pacific/Galapagos', -0.9, -89.6), ('EE', 'Europe/Tallinn', 59.42, 24.75), ('EG', 'Africa/Cairo', 30.05, 31.25), ('EH', 'Africa/El_Aaiun', 27.15, -13.2),
  ('ER', 'Africa/Asmara', 15.33, 38.88), ('ES', 'Africa/Ceuta', 35.88, -5.32), ('ES', 'Atlantic/Canary', 28.1, -15.4), ('ES', 'Europe/Madrid', 40.4, -3.68),
  ('ET', 'Africa/Addis_Ababa', 9.03, 38.7), ('FI', 'Europe/Helsinki', 60.17, 24.97), ('FJ', 'Pacific/Fiji', -18.13, 178.42), ('FK', 'Atlantic/Stanley', -51.7, -57.85),
  ('FM', 'Pacific/Chuuk', 7.42, 151.78), ('FM', 'Pacific/Kosrae', 5.32, 162.98), ('FM', 'Pacific/Pohnpei', 6.97, 158.22), ('FO', 'Atlantic/Faroe', 62.02, -6.77),
  ('FR', 'Europe/Paris', 48.87, 2.33), ('GA', 'Africa/Libreville', 0.38, 9.45), ('GB', 'Europe/London', 51.51, -0.13), ('GD', 'America/Grenada', 12.05, -61.75),
  ('GE', 'Asia/Tbilisi', 41.72, 44.82), ('GF', 'America/Cayenne', 4.93, -52.33), ('GG', 'Europe/Guernsey', 49.45, -2.54), ('GH', 'Africa/Accra', 5.55, -0.22),
  ('GI', 'Europe/Gibraltar', 36.13, -5.35), ('GL', 'America/Danmarkshavn', 76.77, -18.67), ('GL', 'America/Nuuk', 64.18, -51.73), ('GL', 'America/Scoresbysund', 70.48, -21.97),
  ('GL', 'America/Thule', 76.57, -68.78), ('GM', 'Africa/Banjul', 13.47, -16.65), ('GN', 'Africa/Conakry', 9.52, -13.72), ('GP', 'America/Guadeloupe', 16.23, -61.53),
  ('GQ', 'Africa/Malabo', 3.75, 8.78), ('GR', 'Europe/Athens', 37.97, 23.72), ('GS', 'Atlantic/South_Georgia', -54.27, -36.53), ('GT', 'America/Guatemala', 14.63, -90.52),
  ('GU', 'Pacific/Guam', 13.47, 144.75), ('GW', 'Africa/Bissau', 11.85, -15.58), ('GY', 'America/Guyana', 6.8, -58.17), ('HK', 'Asia/Hong_Kong', 22.28, 114.15),
  ('HN', 'America/Tegucigalpa', 14.1, -87.22), ('HR', 'Europe/Zagreb', 45.8, 15.97), ('HT', 'America/Port-au-Prince', 18.53, -72.33), ('HU', 'Europe/Budapest', 47.5, 19.08),
  ('ID', 'Asia/Jakarta', -6.17, 106.8), ('ID', 'Asia/Jayapura', -2.53, 140.7), ('ID', 'Asia/Makassar', -5.12, 119.4), ('ID', 'Asia/Pontianak', -0.03, 109.33),
  ('IE', 'Europe/Dublin', 53.33, -6.25), ('IL', 'Asia/Jerusalem', 31.78, 35.22), ('IM', 'Europe/Isle_of_Man', 54.15, -4.47), ('IN', 'Asia/Kolkata', 22.53, 88.37),
  ('IO', 'Indian/Chagos', -7.33, 72.42), ('IQ', 'Asia/Baghdad', 33.35, 44.42), ('IR', 'Asia/Tehran', 35.67, 51.43), ('IS', 'Atlantic/Reykjavik', 64.15, -21.85),
  ('IT', 'Europe/Rome', 41.9, 12.48), ('JE', 'Europe/Jersey', 49.18, -2.11), ('JM', 'America/Jamaica', 17.97, -76.79), ('JO', 'Asia/Amman', 31.95, 35.93),
  ('JP', 'Asia/Tokyo', 35.65, 139.74), ('KE', 'Africa/Nairobi', -1.28, 36.82), ('KG', 'Asia/Bishkek', 42.9, 74.6), ('KH', 'Asia/Phnom_Penh', 11.55, 104.92),
  ('KI', 'Pacific/Kanton', -2.78, -171.72), ('KI', 'Pacific/Kiritimati', 1.87, -157.33), ('KI', 'Pacific/Tarawa', 1.42, 173.0), ('KM', 'Indian/Comoro', -11.68, 43.27),
  ('KN', 'America/St_Kitts', 17.3, -62.72), ('KP', 'Asia/Pyongyang', 39.02, 125.75), ('KR', 'Asia/Seoul', 37.55, 126.97), ('KW', 'Asia/Kuwait', 29.33, 47.98),
  ('KY', 'America/Cayman', 19.3, -81.38), ('KZ', 'Asia/Almaty', 43.25, 76.95), ('KZ', 'Asia/Aqtau', 44.52, 50.27), ('KZ', 'Asia/Aqtobe', 50.28, 57.17),
  ('KZ', 'Asia/Atyrau', 47.12, 51.93), ('KZ', 'Asia/Oral', 51.22, 51.35), ('KZ', 'Asia/Qostanay', 53.2, 63.62), ('KZ', 'Asia/Qyzylorda', 44.8, 65.47),
  ('LA', 'Asia/Vientiane', 17.97, 102.6), ('LB', 'Asia/Beirut', 33.88, 35.5), ('LC', 'America/St_Lucia', 14.02, -61.0), ('LI', 'Europe/Vaduz', 47.15, 9.52),
  ('LK', 'Asia/Colombo', 6.93, 79.85), ('LR', 'Africa/Monrovia', 6.3, -10.78), ('LS', 'Africa/Maseru', -29.47, 27.5), ('LT', 'Europe/Vilnius', 54.68, 25.32),
  ('LU', 'Europe/Luxembourg', 49.6, 6.15), ('LV', 'Europe/Riga', 56.95, 24.1), ('LY', 'Africa/Tripoli', 32.9, 13.18), ('MA', 'Africa/Casablanca', 33.65, -7.58),
  ('MC', 'Europe/Monaco', 43.7, 7.38), ('MD', 'Europe/Chisinau', 47.0, 28.83), ('ME', 'Europe/Podgorica', 42.43, 19.27), ('MF', 'America/Marigot', 18.07, -63.08),
  ('MG', 'Indian/Antananarivo', -18.92, 47.52), ('MH', 'Pacific/Kwajalein', 9.08, 167.33), ('MH', 'Pacific/Majuro', 7.15, 171.2), ('MK', 'Europe/Skopje', 41.98, 21.43),
  ('ML', 'Africa/Bamako', 12.65, -8.0), ('MM', 'Asia/Yangon', 16.78, 96.17), ('MN', 'Asia/Hovd', 48.02, 91.65), ('MN', 'Asia/Ulaanbaatar', 47.92, 106.88),
  ('MO', 'Asia/Macau', 22.2, 113.54), ('MP', 'Pacific/Saipan', 15.2, 145.75), ('MQ', 'America/Martinique', 14.6, -61.08), ('MR', 'Africa/Nouakchott', 18.1, -15.95),
  ('MS', 'America/Montserrat', 16.72, -62.22), ('MT', 'Europe/Malta', 35.9, 14.52), ('MU', 'Indian/Mauritius', -20.17, 57.5), ('MV', 'Indian/Maldives', 4.17, 73.5),
  ('MW', 'Africa/Blantyre', -15.78, 35.0), ('MX', 'America/Bahia_Banderas', 20.8, -105.25), ('MX', 'America/Cancun', 21.08, -86.77), ('MX', 'America/Chihuahua', 28.63, -106.08),
  ('MX', 'America/Ciudad_Juarez', 31.73, -106.48), ('MX', 'America/Hermosillo', 29.07, -110.97), ('MX', 'America/Matamoros', 25.83, -97.5), ('MX', 'America/Mazatlan', 23.22, -106.42),
  ('MX', 'America/Merida', 20.97, -89.62), ('MX', 'America/Mexico_City', 19.4, -99.15), ('MX', 'America/Monterrey', 25.67, -100.32), ('MX', 'America/Ojinaga', 29.57, -104.42),
  ('MX', 'America/Tijuana', 32.53, -117.02), ('MY', 'Asia/Kuala_Lumpur', 3.17, 101.7), ('MY', 'Asia/Kuching', 1.55, 110.33), ('MZ', 'Africa/Maputo', -25.97, 32.58),
  ('NA', 'Africa/Windhoek', -22.57, 17.1), ('NC', 'Pacific/Noumea', -22.27, 166.45), ('NE', 'Africa/Niamey', 13.52, 2.12), ('NF', 'Pacific/Norfolk', -29.05, 167.97),
  ('NG', 'Africa/Lagos', 6.45, 3.4), ('NI', 'America/Managua', 12.15, -86.28), ('NL', 'Europe/Amsterdam', 52.37, 4.9), ('NO', 'Europe/Oslo', 59.92, 10.75),
  ('NP', 'Asia/Kathmandu', 27.72, 85.32), ('NR', 'Pacific/Nauru', -0.52, 166.92), ('NU', 'Pacific/Niue', -19.02, -169.92), ('NZ', 'Pacific/Auckland', -36.87, 174.77),
  ('NZ', 'Pacific/Chatham', -43.95, -176.55), ('OM', 'Asia/Muscat', 23.6, 58.58), ('PA', 'America/Panama', 8.97, -79.53), ('PE', 'America/Lima', -12.05, -77.05),
  ('PF', 'Pacific/Gambier', -23.13, -134.95), ('PF', 'Pacific/Marquesas', -9.0, -139.5), ('PF', 'Pacific/Tahiti', -17.53, -149.57), ('PG', 'Pacific/Bougainville', -6.22, 155.57),
  ('PG', 'Pacific/Port_Moresby', -9.5, 147.17), ('PH', 'Asia/Manila', 14.59, 120.97), ('PK', 'Asia/Karachi', 24.87, 67.05), ('PL', 'Europe/Warsaw', 52.25, 21.0),
  ('PM', 'America/Miquelon', 47.05, -56.33), ('PN', 'Pacific/Pitcairn', -25.07, -130.08), ('PR', 'America/Puerto_Rico', 18.47, -66.11), ('PS', 'Asia/Gaza', 31.5, 34.47),
  ('PS', 'Asia/Hebron', 31.53, 35.09), ('PT', 'Atlantic/Azores', 37.73, -25.67), ('PT', 'Atlantic/Madeira', 32.63, -16.9), ('PT', 'Europe/Lisbon', 38.72, -9.13),
  ('PW', 'Pacific/Palau', 7.33, 134.48), ('PY', 'America/Asuncion', -25.27, -57.67), ('QA', 'Asia/Qatar', 25.28, 51.53), ('RE', 'Indian/Reunion', -20.87, 55.47),
  ('RO', 'Europe/Bucharest', 44.43, 26.1), ('RS', 'Europe/Belgrade', 44.83, 20.5), ('RU', 'Asia/Anadyr', 64.75, 177.48), ('RU', 'Asia/Barnaul', 53.37, 83.75),
  ('RU', 'Asia/Chita', 52.05, 113.47), ('RU', 'Asia/Irkutsk', 52.27, 104.33), ('RU', 'Asia/Kamchatka', 53.02, 158.65), ('RU', 'Asia/Khandyga', 62.66, 135.55),
  ('RU', 'Asia/Krasnoyarsk', 56.02, 92.83), ('RU', 'Asia/Magadan', 59.57, 150.8), ('RU', 'Asia/Novokuznetsk', 53.75, 87.12), ('RU', 'Asia/Novosibirsk', 55.03, 82.92),
  ('RU', 'Asia/Omsk', 55.0, 73.4), ('RU', 'Asia/Sakhalin', 46.97, 142.7), ('RU', 'Asia/Srednekolymsk', 67.47, 153.72), ('RU', 'Asia/Tomsk', 56.5, 84.97),
  ('RU', 'Asia/Ust-Nera', 64.56, 143.23), ('RU', 'Asia/Vladivostok', 43.17, 131.93), ('RU', 'Asia/Yakutsk', 62.0, 129.67), ('RU', 'Asia/Yekaterinburg', 56.85, 60.6),
  ('RU', 'Europe/Astrakhan', 46.35, 48.05), ('RU', 'Europe/Kaliningrad', 54.72, 20.5), ('RU', 'Europe/Kirov', 58.6, 49.65), ('RU', 'Europe/Moscow', 55.76, 37.62),
  ('RU', 'Europe/Samara', 53.2, 50.15), ('RU', 'Europe/Saratov', 51.57, 46.03), ('RU', 'Europe/Ulyanovsk', 54.33, 48.4), ('RU', 'Europe/Volgograd', 48.73, 44.42),
  ('RW', 'Africa/Kigali', -1.95, 30.07), ('SA', 'Asia/Riyadh', 24.63, 46.72), ('SB', 'Pacific/Guadalcanal', -9.53, 160.2), ('SC', 'Indian/Mahe', -4.67, 55.47),
  ('SD', 'Africa/Khartoum', 15.6, 32.53), ('SE', 'Europe/Stockholm', 59.33, 18.05), ('SG', 'Asia/Singapore', 1.28, 103.85), ('SH', 'Atlantic/St_Helena', -15.92, -5.7),
  ('SI', 'Europe/Ljubljana', 46.05, 14.52), ('SJ', 'Arctic/Longyearbyen', 78.0, 16.0), ('SK', 'Europe/Bratislava', 48.15, 17.12), ('SL', 'Africa/Freetown', 8.5, -13.25),
  ('SM', 'Europe/San_Marino', 43.92, 12.47), ('SN', 'Africa/Dakar', 14.67, -17.43), ('SO', 'Africa/Mogadishu', 2.07, 45.37), ('SR', 'America/Paramaribo', 5.83, -55.17),
  ('SS', 'Africa/Juba', 4.85, 31.62), ('ST', 'Africa/Sao_Tome', 0.33, 6.73), ('SV', 'America/El_Salvador', 13.7, -89.2), ('SX', 'America/Lower_Princes', 18.05, -63.05),
  ('SY', 'Asia/Damascus', 33.5, 36.3), ('SZ', 'Africa/Mbabane', -26.3, 31.1), ('TC', 'America/Grand_Turk', 21.47, -71.13), ('TD', 'Africa/Ndjamena', 12.12, 15.05),
  ('TF', 'Indian/Kerguelen', -49.35, 70.22), ('TG', 'Africa/Lome', 6.13, 1.22), ('TH', 'Asia/Bangkok', 13.75, 100.52), ('TJ', 'Asia/Dushanbe', 38.58, 68.8),
  ('TK', 'Pacific/Fakaofo', -9.37, -171.23), ('TL', 'Asia/Dili', -8.55, 125.58), ('TM', 'Asia/Ashgabat', 37.95, 58.38), ('TN', 'Africa/Tunis', 36.8, 10.18),
  ('TO', 'Pacific/Tongatapu', -21.13, -175.2), ('TR', 'Europe/Istanbul', 41.02, 28.97), ('TT', 'America/Port_of_Spain', 10.65, -61.52), ('TV', 'Pacific/Funafuti', -8.52, 179.22),
  ('TW', 'Asia/Taipei', 25.05, 121.5), ('TZ', 'Africa/Dar_es_Salaam', -6.8, 39.28), ('UA', 'Europe/Kyiv', 50.43, 30.52), ('UA', 'Europe/Simferopol', 44.95, 34.1),
  ('UG', 'Africa/Kampala', 0.32, 32.42), ('UM', 'Pacific/Midway', 28.22, -177.37), ('UM', 'Pacific/Wake', 19.28, 166.62), ('UY', 'America/Montevideo', -34.91, -56.21),
  ('UZ', 'Asia/Samarkand', 39.67, 66.8), ('UZ', 'Asia/Tashkent', 41.33, 69.3), ('VA', 'Europe/Vatican', 41.9, 12.45), ('VC', 'America/St_Vincent', 13.15, -61.23),
  ('VE', 'America/Caracas', 10.5, -66.93), ('VG', 'America/Tortola', 18.45, -64.62), ('VI', 'America/St_Thomas', 18.35, -64.93), ('VN', 'Asia/Ho_Chi_Minh', 10.75, 106.67),
  ('VU', 'Pacific/Efate', -17.67, 168.42), ('WF', 'Pacific/Wallis', -13.3, -176.17), ('WS', 'Pacific/Apia', -13.83, -171.73), ('YE', 'Asia/Aden', 12.75, 45.2),
  ('YT', 'Indian/Mayotte', -12.78, 45.23), ('ZA', 'Africa/Johannesburg', -26.25, 28.0), ('ZM', 'Africa/Lusaka', -15.42, 28.28), ('ZW', 'Africa/Harare', -17.83, 31.05);

-- Kosovo has no zone.tab entry; it keeps Central European time.
insert into private.tz_zones (country_code, tz, lat, lng) values ('XK', 'Europe/Belgrade', 42.67, 21.17);

-- Only zones this Postgres build knows.
delete from private.tz_zones z where not exists (select 1 from pg_catalog.pg_timezone_names n where n.name = z.tz);

-- POSIX-style names: 'Etc/GMT-5' is five hours ahead of UTC.
create or replace function private.solar_timezone(p_lng double precision)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when n > 0 then 'Etc/GMT-' || n when n < 0 then 'Etc/GMT+' || (-n) else 'Etc/GMT' end
  from (select greatest(-12, least(14, round(coalesce(p_lng, 0) / 15.0)::integer)) as n) s;
$$;

create or replace function private.compute_city_timezone(
  p_country text, p_region text, p_lat double precision, p_lng double precision
)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_tz text;
begin
  if p_country = 'US' then
    return case
      when p_region in ('CT', 'DC', 'DE', 'GA', 'MA', 'MD', 'ME', 'NC', 'NH', 'NJ', 'NY', 'OH', 'PA', 'RI', 'SC', 'VA', 'VT', 'WV')
        then 'America/New_York'
      -- The Upper Peninsula's four western counties keep Central time.
      when p_region = 'MI' then case when p_lat >= 45.0 and p_lng <= -87.55 then 'America/Menominee' else 'America/Detroit' end
      -- Northwest Indiana (Chicago area) and the Evansville corner are Central.
      when p_region = 'IN' then case
        when (p_lat > 40.85 and p_lng < -86.5) or (p_lat < 38.25 and p_lng < -86.6) or (p_lat < 38.45 and p_lng < -87.4)
          then 'America/Chicago'
        else 'America/Indiana/Indianapolis'
      end
      when p_region = 'KY' then case
        when p_lng < -86.1 or (p_lat < 37.2 and p_lng < -85.0) then 'America/Chicago'
        else 'America/Kentucky/Louisville'
      end
      -- East Tennessee, including the Chattanooga area, is Eastern.
      when p_region = 'TN' then case
        when p_lng > -84.95 or (p_lat < 35.5 and p_lng > -85.45 and not (p_lat > 35.3 and p_lng < -85.2))
          then 'America/New_York'
        else 'America/Chicago'
      end
      -- The panhandle west of the Apalachicola River is Central.
      when p_region = 'FL' then case when p_lng < -85.0 and p_lat > 29.5 then 'America/Chicago' else 'America/New_York' end
      when p_region = 'TX' then case when p_lng < -104.9 then 'America/Denver' else 'America/Chicago' end
      when p_region = 'ND' then case when p_lat < 47.3 and p_lng < -101.9 then 'America/Denver' else 'America/Chicago' end
      when p_region = 'SD' then case when p_lng < -100.6 then 'America/Denver' else 'America/Chicago' end
      when p_region = 'NE' then case when p_lng < -101.4 then 'America/Denver' else 'America/Chicago' end
      when p_region = 'KS' then case when p_lng < -101.47 and p_lat > 37.73 then 'America/Denver' else 'America/Chicago' end
      when p_region in ('AL', 'AR', 'IA', 'IL', 'LA', 'MN', 'MO', 'MS', 'OK', 'WI') then 'America/Chicago'
      -- North Idaho is Pacific; Malheur County, Oregon is Mountain; West Wendover, Nevada is Mountain.
      when p_region = 'ID' then case when p_lat > 45.5 then 'America/Los_Angeles' else 'America/Boise' end
      when p_region = 'OR' then case when p_lat < 44.5 and p_lng > -118.25 then 'America/Boise' else 'America/Los_Angeles' end
      when p_region = 'NV' then case when p_lng > -114.1 then 'America/Denver' else 'America/Los_Angeles' end
      when p_region = 'AZ' then 'America/Phoenix'
      when p_region in ('CO', 'MT', 'NM', 'UT', 'WY') then 'America/Denver'
      when p_region in ('CA', 'WA') then 'America/Los_Angeles'
      when p_region = 'AK' then case when p_lng < -169.0 then 'America/Adak' else 'America/Anchorage' end
      when p_region = 'HI' then 'Pacific/Honolulu'
      else null
    end;
  elsif p_country = 'CA' then
    return case p_region
      when 'AB' then 'America/Edmonton'
      when 'BC' then case
        when p_lat > 55.0 and p_lng > -122.3 then 'America/Dawson_Creek'
        when p_lat < 49.3 and p_lng between -116.8 and -116.3 then 'America/Creston'
        when p_lat < 52.5 and p_lng > -117.0 then 'America/Edmonton'
        else 'America/Vancouver'
      end
      when 'MB' then 'America/Winnipeg'
      when 'NB' then 'America/Moncton'
      when 'NL' then case when p_lat > 52.0 then 'America/Goose_Bay' else 'America/St_Johns' end
      when 'NS' then 'America/Halifax'
      when 'PE' then 'America/Halifax'
      when 'NT' then 'America/Edmonton'
      when 'NU' then case when p_lng < -102.0 then 'America/Cambridge_Bay' when p_lng < -85.0 then 'America/Rankin_Inlet' else 'America/Iqaluit' end
      when 'ON' then case when p_lng < -90.0 then 'America/Winnipeg' else 'America/Toronto' end
      when 'QC' then 'America/Toronto'
      when 'SK' then case when p_lng < -109.9 then 'America/Edmonton' else 'America/Regina' end
      when 'YT' then 'America/Whitehorse'
      else null
    end;
  elsif p_country = 'AU' then
    return case p_region
      when 'ACT' then 'Australia/Sydney'
      when 'NSW' then case when p_lng < 142.0 then 'Australia/Broken_Hill' else 'Australia/Sydney' end
      when 'NT' then 'Australia/Darwin'
      when 'QLD' then 'Australia/Brisbane'
      when 'SA' then 'Australia/Adelaide'
      when 'TAS' then 'Australia/Hobart'
      when 'VIC' then 'Australia/Melbourne'
      when 'WA' then 'Australia/Perth'
      else null
    end;
  end if;

  select z.tz into v_tz
  from private.tz_zones z
  where z.country_code = p_country
  order by power(z.lat - p_lat, 2) + power((z.lng - p_lng) * cos(radians(p_lat)), 2)
  limit 1;
  return coalesce(v_tz, private.solar_timezone(p_lng));
end;
$$;

create table private.city_timezones (
  city_id integer primary key references public.cities (id) on delete cascade,
  tz text not null
);

insert into private.city_timezones (city_id, tz)
select t.id, t.tz
from (
  select c.id, private.compute_city_timezone(c.country_code, c.region_code, c.lat, c.lng) as tz
  from public.cities c
) t
where t.tz is not null;

-- New or corrected cities get their zone too.
create or replace function private.cities_sync_timezone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tz text := private.compute_city_timezone(new.country_code, new.region_code, new.lat, new.lng);
begin
  if v_tz is null then
    delete from private.city_timezones where city_id = new.id;
  else
    insert into private.city_timezones (city_id, tz) values (new.id, v_tz)
    on conflict (city_id) do update set tz = excluded.tz;
  end if;
  return null;
end;
$$;

create trigger cities_sync_timezone
after insert or update of country_code, region_code, lat, lng on public.cities
for each row execute function private.cities_sync_timezone();

-- A member's IANA time zone: their city's, else America/Chicago.
create or replace function private.member_timezone(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select ct.tz from public.profiles p join private.city_timezones ct on ct.city_id = p.city_id where p.id = p_user),
    'America/Chicago'
  );
$$;

-- -----------------------------------------------------------------------------
-- Preferences. No row means everything is on. Members change them through set_lifecycle_preference;
-- unsubscribe links go through set_lifecycle_email_preference (service role, after the token check).
-- -----------------------------------------------------------------------------
create table public.lifecycle_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  likes_digest boolean not null default true,
  reminders boolean not null default true,
  picks_push boolean not null default true,
  winback_email boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.lifecycle_preferences enable row level security;
revoke all on public.lifecycle_preferences from anon, authenticated;
grant select on public.lifecycle_preferences to authenticated;
create policy "lifecycle_preferences: read own" on public.lifecycle_preferences
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Kinds: likes_digest, reminders, picks_push, winback; 'all_email' switches off every kind that can
-- arrive by email (an "unsubscribe from everything" link).
create or replace function private.apply_lifecycle_preference(p_user uuid, p_kind text, p_enabled boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_kind is null or p_kind not in ('likes_digest', 'reminders', 'picks_push', 'winback', 'all_email') or p_enabled is null then
    raise exception 'invalid_kind' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    return;
  end if;
  insert into public.lifecycle_preferences as lp (user_id, likes_digest, reminders, picks_push, winback_email)
  values (
    p_user,
    case when p_kind in ('likes_digest', 'all_email') then p_enabled else true end,
    case when p_kind in ('reminders', 'all_email') then p_enabled else true end,
    case when p_kind = 'picks_push' then p_enabled else true end,
    case when p_kind in ('winback', 'all_email') then p_enabled else true end
  )
  on conflict (user_id) do update
  set likes_digest = case when p_kind in ('likes_digest', 'all_email') then p_enabled else lp.likes_digest end,
      reminders = case when p_kind in ('reminders', 'all_email') then p_enabled else lp.reminders end,
      picks_push = case when p_kind = 'picks_push' then p_enabled else lp.picks_push end,
      winback_email = case when p_kind in ('winback', 'all_email') then p_enabled else lp.winback_email end,
      updated_at = now();
end;
$$;

create or replace function public.set_lifecycle_preference(p_kind text, p_enabled boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_kind is null or p_kind not in ('likes_digest', 'reminders', 'picks_push', 'winback') then
    raise exception 'invalid_kind' using errcode = 'P0001';
  end if;
  perform private.apply_lifecycle_preference(v_uid, p_kind, p_enabled);
end;
$$;

create or replace function public.set_lifecycle_email_preference(p_user uuid, p_kind text, p_enabled boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.apply_lifecycle_preference(p_user, p_kind, p_enabled);
end;
$$;

-- -----------------------------------------------------------------------------
-- The send log: one row per send (or would-be send, for the holdout). Unique (kind, ref) is the
-- idempotency key:
--   likes_digest  user:local date             (one a day)
--   your_turn     match:the member's last message before the other person's turn (one per turn)
--   picks         user:local date             (one a day)
--   winback       user:start of the absence:step (steps 1-3, one each per absence)
-- -----------------------------------------------------------------------------
create table public.lifecycle_sends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  ref text not null,
  channel text not null,
  status text not null default 'processing',
  local_date date not null,
  data jsonb not null default '{}',
  sent_at timestamptz not null default now(),
  finished_at timestamptz,
  error text,
  constraint lifecycle_sends_ref_unique unique (kind, ref),
  constraint lifecycle_sends_kind check (kind in ('likes_digest', 'your_turn', 'picks', 'winback')),
  constraint lifecycle_sends_channel check (channel in ('push', 'email')),
  constraint lifecycle_sends_status check (status in ('processing', 'sent', 'failed', 'skipped', 'holdout'))
);

create index lifecycle_sends_user_idx on public.lifecycle_sends (user_id, kind, sent_at desc);
create index lifecycle_sends_user_day_idx on public.lifecycle_sends (user_id, local_date);
create index lifecycle_sends_sent_idx on public.lifecycle_sends (sent_at);
create index lifecycle_sends_processing_idx on public.lifecycle_sends (sent_at) where status = 'processing';

alter table public.lifecycle_sends enable row level security;
revoke all on public.lifecycle_sends from anon, authenticated;
grant select on public.lifecycle_sends to authenticated;
create policy "lifecycle_sends: staff read" on public.lifecycle_sends
  for select to authenticated
  using ((select public.is_admin()));

-- "Your turn" looks for conversations whose last message is 1-3 days old.
create index matches_last_message_idx on public.matches (last_message_at)
  where unmatched_at is null and last_message_at is not null;

-- -----------------------------------------------------------------------------
-- Selection helpers
-- -----------------------------------------------------------------------------
-- 7 of every 100 members, fixed forever by their id.
create or replace function private.lifecycle_holdout(p_user uuid)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (('x' || left(md5(p_user::text || 'lifecycle'), 8))::bit(32)::bigint % 100) < 7;
$$;

-- Non-message pushes in [p_from, p_to): lifecycle pushes plus match, like and star pushes.
create or replace function private.lifecycle_push_count(p_user uuid, p_from timestamptz, p_to timestamptz)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (
    select count(*) from public.lifecycle_sends s
    where s.user_id = p_user and s.channel = 'push' and s.status in ('processing', 'sent')
      and s.sent_at >= p_from and s.sent_at < p_to
  )::integer + (
    select count(*) from public.notifications n
    where n.user_id = p_user and n.type in ('match', 'like', 'superlike') and n.push_status = 'sent'
      and n.pushed_at >= p_from and n.pushed_at < p_to
  )::integer;
$$;

-- Active members with their local clock, switches and channels.
create or replace function private.lifecycle_audience(p_now timestamptz, p_users uuid[] default null)
returns table (
  user_id uuid,
  local_ts timestamp,
  local_date date,
  day_start timestamptz,
  day_end timestamptz,
  quiet boolean,
  holdout boolean,
  last_active_at timestamptz,
  email text,
  has_device boolean,
  likes_digest boolean,
  reminders boolean,
  picks_push boolean,
  winback_email boolean,
  push_on_like boolean,
  push_on_message boolean,
  email_on_message boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    z.local_ts,
    z.local_ts::date,
    date_trunc('day', z.local_ts) at time zone z.tz,
    (date_trunc('day', z.local_ts) + interval '1 day') at time zone z.tz,
    extract(hour from z.local_ts) >= 22 or extract(hour from z.local_ts) < 8,
    private.lifecycle_holdout(p.id),
    p.last_active_at,
    case when u.email_confirmed_at is not null then u.email end,
    exists (select 1 from public.push_subscriptions s where s.user_id = p.id),
    coalesce(lp.likes_digest, true),
    coalesce(lp.reminders, true),
    coalesce(lp.picks_push, true),
    coalesce(lp.winback_email, true),
    p.push_on_like,
    p.push_on_message,
    p.email_on_message
  from public.profiles p
  join auth.users u on u.id = p.id
  left join private.city_timezones ct on ct.city_id = p.city_id
  left join public.lifecycle_preferences lp on lp.user_id = p.id
  cross join lateral (
    select coalesce(ct.tz, 'America/Chicago') as tz, p_now at time zone coalesce(ct.tz, 'America/Chicago') as local_ts
  ) z
  where p.status = 'active'
    and not p.is_demo
    and (p_users is null or p.id = any (p_users));
$$;

-- Likes waiting for an answer, from people the member can still see (mirrors get_likes_received).
create or replace function private.lifecycle_pending_likes(p_user uuid, p_since timestamptz, p_until timestamptz)
returns table (liker_id uuid, liker_name text, action public.swipe_action, liked_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select liker.id, liker.display_name, sw.action, sw.created_at
  from public.swipes sw
  join public.profiles liker on liker.id = sw.swiper_id
  where sw.target_id = p_user
    and sw.action in ('like', 'superlike')
    and (p_since is null or sw.created_at > p_since)
    and sw.created_at <= p_until
    and liker.status = 'active'
    and not liker.hidden_pending_review
    and (not liker.is_demo or (select c.show_demo_profiles from public.app_config c where c.id = 1))
    and not exists (select 1 from public.swipes mine where mine.swiper_id = p_user and mine.target_id = sw.swiper_id)
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = p_user and b.blocked_id = sw.swiper_id)
         or (b.blocker_id = sw.swiper_id and b.blocked_id = p_user)
    );
$$;

-- Matches where the other person wrote last and is still reachable.
create or replace function private.lifecycle_unanswered_chats(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.matches m
  join public.profiles o on o.id = m.last_message_sender
  where (m.user_a = p_user or m.user_b = p_user)
    and m.unmatched_at is null
    and m.last_message_sender is not null
    and m.last_message_sender <> p_user
    and o.status in ('active', 'paused')
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = p_user and b.blocked_id = o.id) or (b.blocker_id = o.id and b.blocked_id = p_user)
    );
$$;

-- People who would show up in the member's deck (the same mutual filters as private.discovery_ranked),
-- optionally only those who joined after p_joined_after. Counts up to p_cap.
create or replace function private.lifecycle_people(
  p_me public.profiles, p_joined_after timestamptz, p_exclude uuid[], p_cap integer
)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_premium boolean;
  v_show_demo boolean;
  v_my_age integer;
  v_min_birth date;
  v_max_birth date;
  v_count integer;
begin
  if p_me.location is null or p_me.birthdate is null or p_me.gender is null then
    return 0;
  end if;
  v_premium := public.is_premium(p_me.id);
  v_my_age := extract(year from age(p_me.birthdate))::integer;
  v_min_birth := (current_date - make_interval(years => p_me.pref_age_max + 1) + interval '1 day')::date;
  v_max_birth := (current_date - make_interval(years => p_me.pref_age_min))::date;
  select show_demo_profiles into v_show_demo from public.app_config where id = 1;

  select count(*)::integer into v_count
  from (
    select 1
    from public.profiles c
    where c.status = 'active'
      and not c.hidden_pending_review
      and c.id <> p_me.id
      and (not c.is_demo or v_show_demo)
      and c.gender = any (p_me.show_me)
      and p_me.gender = any (c.show_me)
      and c.birthdate between v_min_birth and v_max_birth
      and v_my_age between c.pref_age_min and c.pref_age_max
      and extensions.st_dwithin(c.location, p_me.location, p_me.pref_distance_km * 1000.0)
      and (p_joined_after is null or c.onboarded_at > p_joined_after)
      and not (c.id = any (coalesce(p_exclude, '{}')))
      and not exists (select 1 from public.swipes s where s.swiper_id = p_me.id and s.target_id = c.id)
      and not exists (select 1 from public.swipes s where s.swiper_id = c.id and s.target_id = p_me.id and s.action = 'pass')
      and not exists (
        select 1 from public.blocks b
        where (b.blocker_id = p_me.id and b.blocked_id = c.id) or (b.blocker_id = c.id and b.blocked_id = p_me.id)
      )
      and exists (select 1 from public.photos ph where ph.user_id = c.id and ph.status = 'approved')
      and (not p_me.pref_verified_only or c.verified_at is not null)
      and (cardinality(p_me.pref_goals) = 0 or c.looking_for = any (p_me.pref_goals))
      and (cardinality(p_me.pref_interests) = 0 or c.interests && p_me.pref_interests)
      and (not v_premium or cardinality(p_me.pref_kids) = 0 or c.kids = any (p_me.pref_kids))
      and (not v_premium or cardinality(p_me.pref_drinking) = 0 or c.drinking = any (p_me.pref_drinking))
      and (not v_premium or cardinality(p_me.pref_smoking) = 0 or c.smoking = any (p_me.pref_smoking))
    limit greatest(coalesce(p_cap, 100), 1)
  ) x;
  return v_count;
end;
$$;

-- -----------------------------------------------------------------------------
-- Who is due, per kind, at p_now. Read-only: claim_lifecycle_sends picks the channel and logs.
--   likes_digest  19:00-21:00 local; likes that arrived since the last roundup and since the member
--                 was last in the app; members seen in the last 3 days (after that, catch-up emails
--                 take over); not while they're in the app.
--   your_turn     the other person wrote last, 24-72 hours ago; one per turn, one a day.
--   picks         09:00-11:00 local; push only; active in the last 14 days; today's picks not opened yet
--                 and there is someone to pick.
--   winback       19:00-21:00 local; away 3, 7 and 14 days (steps 1-3, nothing after 21 days); at
--                 least 3 days apart; only with something real to say.
-- -----------------------------------------------------------------------------
create or replace function private.lifecycle_candidates(p_kind text, p_now timestamptz, p_users uuid[] default null)
returns table (
  user_id uuid,
  ref text,
  local_date date,
  day_start timestamptz,
  day_end timestamptz,
  holdout boolean,
  push_ok boolean,
  email_ok boolean,
  data jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_kind = 'likes_digest' then
    return query
    select a.user_id, a.user_id::text || ':' || a.local_date::text, a.local_date, a.day_start, a.day_end, a.holdout,
      a.has_device and a.push_on_like,
      a.email is not null,
      jsonb_build_object('likes', l.likes, 'stars', l.stars, 'since', s.since)
    from private.lifecycle_audience(p_now, p_users) a
    cross join lateral (
      select greatest(
        a.last_active_at,
        p_now - interval '7 days',
        coalesce((
          select max(x.sent_at) from public.lifecycle_sends x
          where x.user_id = a.user_id and x.kind = 'likes_digest' and x.status in ('processing', 'sent', 'holdout')
        ), '-infinity'::timestamptz)
      ) as since
    ) s
    cross join lateral (
      select count(*)::integer as likes, (count(*) filter (where pl.action = 'superlike'))::integer as stars
      from private.lifecycle_pending_likes(a.user_id, s.since, p_now) pl
    ) l
    where a.likes_digest
      and not a.quiet
      and extract(hour from a.local_ts) in (19, 20)
      and a.last_active_at > p_now - interval '3 days'
      and a.last_active_at < p_now - interval '30 minutes'
      and l.likes > 0
      and not exists (
        select 1 from public.lifecycle_sends x
        where x.user_id = a.user_id and x.kind = 'winback' and x.local_date = a.local_date
          and x.status in ('processing', 'sent', 'holdout')
      );

  elsif p_kind = 'your_turn' then
    return query
    select distinct on (a.user_id)
      a.user_id, t.ref, a.local_date, a.day_start, a.day_end, a.holdout,
      a.has_device and a.push_on_message,
      a.email is not null and a.email_on_message,
      jsonb_build_object(
        'match_id', t.match_id,
        'other_id', t.other_id,
        'waiting_hours', floor(extract(epoch from (p_now - t.last_message_at)) / 3600)::integer
      )
    from (
      select
        m.id as match_id,
        m.last_message_sender as other_id,
        m.last_message_at,
        case when m.last_message_sender = m.user_a then m.user_b else m.user_a end as member_id
      from public.matches m
      where m.unmatched_at is null
        and m.last_message_sender is not null
        and m.last_message_at <= p_now - interval '24 hours'
        and m.last_message_at > p_now - interval '72 hours'
    ) t0
    cross join lateral (
      select t0.*,
        t0.match_id::text || ':' || coalesce((
          select (floor(extract(epoch from max(msg.created_at)) * 1000))::bigint::text
          from public.messages msg
          where msg.match_id = t0.match_id and msg.sender_id = t0.member_id
        ), 'none') as ref
    ) t
    join private.lifecycle_audience(p_now, p_users) a on a.user_id = t.member_id
    join public.profiles o on o.id = t.other_id
    where a.reminders
      and not a.quiet
      and a.last_active_at < p_now - interval '15 minutes'
      and o.status in ('active', 'paused')
      and not exists (
        select 1 from public.blocks b
        where (b.blocker_id = a.user_id and b.blocked_id = o.id) or (b.blocker_id = o.id and b.blocked_id = a.user_id)
      )
      and not exists (select 1 from public.lifecycle_sends x where x.kind = 'your_turn' and x.ref = t.ref)
      and not exists (
        select 1 from public.lifecycle_sends x
        where x.user_id = a.user_id and x.kind = 'your_turn' and x.local_date = a.local_date
          and x.status in ('processing', 'sent', 'holdout')
      )
    order by a.user_id, t.last_message_at desc;

  elsif p_kind = 'picks' then
    return query
    select a.user_id, a.user_id::text || ':' || a.local_date::text, a.local_date, a.day_start, a.day_end, a.holdout,
      true, false, '{}'::jsonb
    from private.lifecycle_audience(p_now, p_users) a
    join public.profiles p on p.id = a.user_id
    left join public.cities c on c.id = p.city_id
    cross join lateral (
      -- The picks day rolls over at local midnight from the longitude, exactly as get_daily_picks does.
      select ((p_now at time zone 'UTC') + make_interval(mins => round(coalesce(c.lng, 0) * 4)::integer))::date as day
    ) pd
    where a.picks_push
      and a.has_device
      and not a.quiet
      and extract(hour from a.local_ts) in (9, 10)
      and a.last_active_at > p_now - interval '14 days'
      and p.location is not null
      and not exists (select 1 from public.daily_picks dp where dp.user_id = a.user_id and dp.day = pd.day)
      and private.lifecycle_people(
        p, null,
        array(select dp.target_id from public.daily_picks dp where dp.user_id = a.user_id and dp.day > pd.day - 7),
        1
      ) > 0;

  elsif p_kind = 'winback' then
    return query
    select a.user_id,
      a.user_id::text || ':' || (floor(extract(epoch from a.last_active_at)))::bigint::text || ':' || st.step::text,
      a.local_date, a.day_start, a.day_end, a.holdout,
      false,
      true,
      jsonb_build_object(
        'step', st.step,
        'days_away', floor(extract(epoch from (p_now - a.last_active_at)) / 86400)::integer,
        'likes', f.likes,
        'new_nearby', f.new_nearby,
        'unread_chats', f.unread_chats
      )
    from private.lifecycle_audience(p_now, p_users) a
    join public.profiles p on p.id = a.user_id
    cross join lateral (
      select case
        when a.last_active_at <= p_now - interval '14 days' then 3
        when a.last_active_at <= p_now - interval '7 days' then 2
        else 1
      end as step
    ) st
    cross join lateral (
      select
        (select count(*)::integer from private.lifecycle_pending_likes(a.user_id, null, p_now)) as likes,
        private.lifecycle_people(p, a.last_active_at, null, 100) as new_nearby,
        private.lifecycle_unanswered_chats(a.user_id) as unread_chats
    ) f
    where a.winback_email
      and a.email is not null
      and not a.quiet
      and extract(hour from a.local_ts) in (19, 20)
      and a.last_active_at <= p_now - interval '3 days'
      and a.last_active_at > p_now - interval '21 days'
      and not exists (
        select 1 from public.lifecycle_sends x
        where x.user_id = a.user_id and x.kind = 'winback' and x.status in ('processing', 'sent', 'holdout')
          and (
            x.sent_at > p_now - interval '3 days'
            or (x.sent_at > a.last_active_at and (x.data ->> 'step')::integer >= st.step)
          )
      )
      and not exists (
        select 1 from public.lifecycle_sends x
        where x.user_id = a.user_id and x.kind = 'likes_digest' and x.local_date = a.local_date
          and x.status in ('processing', 'sent', 'holdout')
      )
      and (f.likes + f.new_nearby + f.unread_chats) > 0;

  else
    raise exception 'invalid_kind' using errcode = 'P0001';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Worker RPCs (service role)
-- -----------------------------------------------------------------------------
-- Picks the channel for each due send (push while the member is under 3 non-message pushes today,
-- else email when that kind can go by email), logs it, and returns what the worker needs to render
-- and deliver it. Holdout members are logged as 'holdout' and never returned. p_now and p_users exist
-- for tests and manual runs.
create or replace function public.claim_lifecycle_sends(
  p_limit integer default 100, p_now timestamptz default null, p_users uuid[] default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := coalesce(p_now, now());
  v_limit integer := least(greatest(coalesce(p_limit, 100), 1), 500);
  v_kind text;
  v_ids uuid[] := '{}';
  v_new uuid[];
begin
  -- One claimer at a time: the daily limits are checked against rows this transaction writes.
  if not pg_try_advisory_xact_lock(hashtextextended('lifecycle_claim', 0)) then
    return '[]'::jsonb;
  end if;

  -- Order matters: earlier kinds count against the caps of later ones.
  foreach v_kind in array array['your_turn', 'winback', 'likes_digest', 'picks'] loop
    exit when cardinality(v_ids) >= v_limit;
    with decided as (
      select c.*,
        case
          when c.push_ok and private.lifecycle_push_count(c.user_id, c.day_start, c.day_end) < 3 then 'push'
          when c.email_ok then 'email'
        end as channel
      from private.lifecycle_candidates(v_kind, v_now, p_users) c
    ),
    inserted as (
      insert into public.lifecycle_sends (user_id, kind, ref, channel, status, local_date, data, sent_at)
      select d.user_id, v_kind, d.ref, d.channel, case when d.holdout then 'holdout' else 'processing' end,
        d.local_date, d.data, v_now
      from decided d
      where d.channel is not null
      order by d.user_id
      limit v_limit - cardinality(v_ids)
      on conflict (kind, ref) do nothing
      returning id, status
    )
    select coalesce(array_agg(i.id) filter (where i.status = 'processing'), '{}') into v_new from inserted i;
    v_ids := v_ids || v_new;
  end loop;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', s.id,
      'kind', s.kind,
      'channel', s.channel,
      'user_id', s.user_id,
      'name', p.display_name,
      'email', case when s.channel = 'email' then u.email end,
      'tier', t.tier,
      'city', c.name,
      'local_date', s.local_date,
      'data', s.data,
      -- Plus and Select see who liked them, so their roundup can name up to three people.
      'names', case when s.kind = 'likes_digest' and t.tier <> 'free' then (
        select coalesce(jsonb_agg(l.liker_name order by l.action = 'superlike' desc, l.liked_at desc), '[]'::jsonb)
        from (
          select pl.liker_name, pl.action, pl.liked_at
          from private.lifecycle_pending_likes(s.user_id, (s.data ->> 'since')::timestamptz, s.sent_at) pl
          where pl.liker_name is not null
          order by pl.action = 'superlike' desc, pl.liked_at desc
          limit 3
        ) l
      ) end,
      'other_name', o.display_name,
      'other_thumb_path', case when o.id is not null then (
        select ph.thumb_path from public.photos ph
        where ph.user_id = o.id and ph.status = 'approved'
        order by ph.position limit 1
      ) end,
      'badge', case when s.channel = 'push' then (
        select count(*) from public.notifications n
        where n.user_id = s.user_id and n.read_at is null and n.type in ('match', 'message', 'like', 'superlike')
      ) end,
      'subscriptions', case when s.channel = 'push' then coalesce((
        select jsonb_agg(jsonb_build_object('endpoint', ps.endpoint, 'p256dh', ps.p256dh, 'auth', ps.auth))
        from public.push_subscriptions ps
        where ps.user_id = s.user_id
      ), '[]'::jsonb) end
    ) order by s.kind, s.user_id)
    from public.lifecycle_sends s
    join public.profiles p on p.id = s.user_id
    join auth.users u on u.id = s.user_id
    left join public.cities c on c.id = p.city_id
    left join public.profiles o on s.kind = 'your_turn' and o.id = (s.data ->> 'other_id')::uuid
    cross join lateral (select public.member_tier(s.user_id) as tier) t
    where s.id = any (v_ids)
  ), '[]'::jsonb);
end;
$$;

create or replace function public.finish_lifecycle_send(p_id uuid, p_status text, p_error text default null)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.lifecycle_sends
  set status = p_status, finished_at = now(), error = left(p_error, 500)
  where id = p_id and status = 'processing' and p_status in ('sent', 'failed', 'skipped');
$$;

-- -----------------------------------------------------------------------------
-- Measurement. Per kind: delivered vs held back, and the share of each that opened the app within two
-- days of the (would-be) send. Per arm: D7 and D30 retention of members who joined in the window.
-- Staff only (or the service role).
-- -----------------------------------------------------------------------------
create or replace function public.admin_lifecycle_report(p_days integer default 28)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 28), 1), 365);
  v_sends jsonb;
  v_cohorts jsonb;
begin
  if (select auth.uid()) is not null and not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(to_jsonb(k) order by k.kind), '[]'::jsonb) into v_sends
  from (
    select
      s.kind,
      count(*) filter (where s.status = 'sent') as sent,
      count(*) filter (where s.status = 'holdout') as held_back,
      count(*) filter (where s.status in ('failed', 'skipped')) as undelivered,
      round(100.0 * avg(r.returned::integer) filter (where s.status = 'sent'), 1) as sent_return_pct,
      round(100.0 * avg(r.returned::integer) filter (where s.status = 'holdout'), 1) as holdout_return_pct
    from public.lifecycle_sends s
    cross join lateral (
      select exists (
        select 1 from public.user_activity ua
        where ua.user_id = s.user_id
          and ua.day between (s.sent_at at time zone 'UTC')::date and (s.sent_at at time zone 'UTC')::date + 2
      ) as returned
    ) r
    -- Only sends whose two-day window has closed.
    where s.sent_at > now() - make_interval(days => v_days) and s.sent_at < now() - interval '2 days'
    group by s.kind
  ) k;

  select coalesce(jsonb_agg(to_jsonb(g) order by g.arm), '[]'::jsonb) into v_cohorts
  from (
    select
      case when private.lifecycle_holdout(p.id) then 'holdout' else 'treatment' end as arm,
      count(*) filter (where p.created_at < now() - interval '14 days') as d7_members,
      round(100.0 * avg(d.d7::integer) filter (where p.created_at < now() - interval '14 days'), 1) as d7_pct,
      count(*) filter (where p.created_at < now() - interval '37 days') as d30_members,
      round(100.0 * avg(d.d30::integer) filter (where p.created_at < now() - interval '37 days'), 1) as d30_pct
    from public.profiles p
    cross join lateral (
      select
        exists (
          select 1 from public.user_activity ua
          where ua.user_id = p.id
            and ua.day >= (p.created_at at time zone 'UTC')::date + 7 and ua.day < (p.created_at at time zone 'UTC')::date + 14
        ) as d7,
        exists (
          select 1 from public.user_activity ua
          where ua.user_id = p.id
            and ua.day >= (p.created_at at time zone 'UTC')::date + 30 and ua.day < (p.created_at at time zone 'UTC')::date + 37
        ) as d30
    ) d
    where not p.is_demo
      and p.onboarded_at is not null
      and p.created_at > now() - make_interval(days => v_days + 37)
    group by 1
  ) g;

  return jsonb_build_object('days', v_days, 'holdout_pct', 7, 'sends', v_sends, 'cohorts', v_cohorts);
end;
$$;

-- -----------------------------------------------------------------------------
-- Scheduling. Every 5 minutes pg_cron closes sends the worker never reported back on (not retried: a
-- missed nudge beats a double one), prunes the log after 13 months, and calls /api/cron/lifecycle with
-- the Vault secrets app_url and cron_secret (see docs/DEPLOY.md). Until both exist it does nothing else.
-- -----------------------------------------------------------------------------
create or replace function private.invoke_lifecycle_worker()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  update public.lifecycle_sends
  set status = 'failed', error = 'abandoned', finished_at = now()
  where status = 'processing' and sent_at < now() - interval '30 minutes';
  delete from public.lifecycle_sends where sent_at < now() - interval '400 days';

  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'app_url' limit 1;
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'cron_secret' limit 1;
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := rtrim(v_url, '/') || '/api/cron/lifecycle',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end;
$$;

select cron.schedule('lifecycle', '2-59/5 * * * *', 'select private.invoke_lifecycle_worker()');

-- -----------------------------------------------------------------------------
-- Grants
-- -----------------------------------------------------------------------------
revoke execute on function
  public.set_lifecycle_preference(text, boolean),
  public.set_lifecycle_email_preference(uuid, text, boolean),
  public.claim_lifecycle_sends(integer, timestamptz, uuid[]),
  public.finish_lifecycle_send(uuid, text, text),
  public.admin_lifecycle_report(integer)
from public, anon;

grant execute on function
  public.set_lifecycle_preference(text, boolean),
  public.admin_lifecycle_report(integer)
to authenticated;

grant execute on function
  public.set_lifecycle_email_preference(uuid, text, boolean),
  public.claim_lifecycle_sends(integer, timestamptz, uuid[]),
  public.finish_lifecycle_send(uuid, text, text),
  public.admin_lifecycle_report(integer)
to service_role;
