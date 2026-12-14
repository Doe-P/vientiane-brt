CREATE TABLE "alerts" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"route_id" text,
	"title_lo" text NOT NULL,
	"title_en" text NOT NULL,
	"body_lo" text NOT NULL,
	"body_en" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "headways" (
	"pattern_id" text NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"headway_s" integer NOT NULL,
	CONSTRAINT "headways_pattern_id_start_time_pk" PRIMARY KEY("pattern_id","start_time"),
	CONSTRAINT "headways_headway_s_check" CHECK ("headways"."headway_s" > 0),
	CONSTRAINT "headways_time_check" CHECK ("headways"."end_time" > "headways"."start_time")
);
--> statement-breakpoint
CREATE TABLE "pattern_stops" (
	"pattern_id" text NOT NULL,
	"seq" smallint NOT NULL,
	"stop_id" text NOT NULL,
	"dist_m" real NOT NULL,
	CONSTRAINT "pattern_stops_pattern_id_seq_pk" PRIMARY KEY("pattern_id","seq")
);
--> statement-breakpoint
CREATE TABLE "patterns" (
	"id" text PRIMARY KEY NOT NULL,
	"route_id" text NOT NULL,
	"direction" smallint NOT NULL,
	"headsign_lo" text NOT NULL,
	"headsign_en" text NOT NULL,
	"shape" geometry(LineString,4326) NOT NULL,
	"length_m" real NOT NULL,
	CONSTRAINT "patterns_direction_check" CHECK ("patterns"."direction" in (0, 1))
);
--> statement-breakpoint
CREATE TABLE "routes" (
	"id" text PRIMARY KEY NOT NULL,
	"short_name" varchar(16) NOT NULL,
	"name_lo" text NOT NULL,
	"name_en" text NOT NULL,
	"color" char(6) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "segment_times" (
	"pattern_id" text NOT NULL,
	"from_seq" smallint NOT NULL,
	"hour_band" smallint NOT NULL,
	"day_type" text NOT NULL,
	"median_s" integer NOT NULL,
	"p90_s" integer NOT NULL,
	"sample_count" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "segment_times_pattern_id_from_seq_hour_band_day_type_pk" PRIMARY KEY("pattern_id","from_seq","hour_band","day_type"),
	CONSTRAINT "segment_times_day_type_check" CHECK ("segment_times"."day_type" in ('weekday', 'weekend')),
	CONSTRAINT "segment_times_p90_check" CHECK ("segment_times"."p90_s" >= "segment_times"."median_s")
);
--> statement-breakpoint
CREATE TABLE "stops" (
	"id" text PRIMARY KEY NOT NULL,
	"name_lo" text NOT NULL,
	"name_en" text NOT NULL,
	"location" geometry(Point,4326) NOT NULL,
	"verified" boolean NOT NULL
);
--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_route_id_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."routes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "headways" ADD CONSTRAINT "headways_pattern_id_patterns_id_fk" FOREIGN KEY ("pattern_id") REFERENCES "public"."patterns"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pattern_stops" ADD CONSTRAINT "pattern_stops_pattern_id_patterns_id_fk" FOREIGN KEY ("pattern_id") REFERENCES "public"."patterns"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pattern_stops" ADD CONSTRAINT "pattern_stops_stop_id_stops_id_fk" FOREIGN KEY ("stop_id") REFERENCES "public"."stops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patterns" ADD CONSTRAINT "patterns_route_id_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."routes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "segment_times" ADD CONSTRAINT "segment_times_pattern_id_patterns_id_fk" FOREIGN KEY ("pattern_id") REFERENCES "public"."patterns"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "alerts_starts_at_ends_at_idx" ON "alerts" USING btree ("starts_at","ends_at");--> statement-breakpoint
CREATE INDEX "pattern_stops_stop_id_idx" ON "pattern_stops" USING btree ("stop_id");--> statement-breakpoint
CREATE INDEX "patterns_shape_gist" ON "patterns" USING gist ("shape");--> statement-breakpoint
CREATE INDEX "stops_location_gist" ON "stops" USING gist ("location");