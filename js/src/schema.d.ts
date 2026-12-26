export interface paths {
    "/trackers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List the trackers of the account
         * @description The trackers of the account, current versions, the ones still followed first and then the
         *     ones filed away.
         */
        get: operations["listTrackers"];
        put?: never;
        /**
         * Create a tracker, in draft
         * @description Creates a tracker in draft: it measures nothing until started. Starting it launches its first
         *     survey immediately, unless it carries a chosen `next_survey_at` still in the future, in which
         *     case the grid starts on that date. That first survey runs on every frequency, `on_demand`
         *     included, where it is also the last one until `POST /trackers/{id}/survey` asks for another.
         *     Manager or above.
         */
        post: operations["createTracker"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/trackers/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        /**
         * Read one tracker
         * @description One tracker, by id. A retired version still answers here with `status: "retired"`, so after an
         *     edit that made a new version, follow the new id rather than the one you had cached.
         */
        get: operations["getTracker"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update the configuration of a tracker
         * @description Takes the same fields as the creation, all optional: only the fields you send change, and a
         *     sent list replaces the previous one entirely: to add a keyword, send the whole list with the
         *     new one in it. A keyword or an analyst left out stops being tracked, and sending it again
         *     brings it back with its history. Keywords, analysts and the title apply in place. Changing
         *     the prompts, engines, frequency or resolution of a version that HAS measured creates a new
         *     version: the score series continues across versions, and the response carries the new
         *     tracker with its new id, next to `version_created`. A version that has not measured yet is
         *     amended in place and keeps its id, so `version_created` is `false`.
         *
         *     On a tracker that is measuring, a new version takes its own survey of the current period
         *     within the hour, debited at its new `cost_per_survey_minor`, unless a `next_survey_at` in the
         *     future makes it wait: name the amount to the person first.
         *
         *     A paused tracker takes all of it, the collection settings included. The call writes the
         *     configuration and nothing else: no survey runs, no credit is reserved, the tracker stays
         *     paused with its `pause_reason`, and what you set takes effect at the next
         *     `POST /trackers/{id}/start`. A version created this way is born paused as well. Manager or
         *     above.
         */
        patch: operations["updateTracker"];
        trace?: never;
    };
    "/trackers/{id}/start": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Start or restart the measurement
         * @description Starts the measurement against the credit balance, and its first survey runs there and then,
         *     whatever the frequency, unless a chosen `next_survey_at` is still in the future: with one set,
         *     nothing runs until that moment, and that holds for a date chosen while the tracker was paused.
         *     Restarting a paused tracker picks its schedule back up, at whatever configuration it carries
         *     now. Replaying it on a tracker already measuring answers with that tracker. Owner only.
         */
        post: operations["startTracker"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/trackers/{id}/survey": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Run one survey now, on top of the schedule
         * @description Runs one survey NOW: the anchor, the frequency and the date of the next scheduled survey are
         *     untouched. Answers `201` with the survey, which carries `on_demand: true` and `requested_at`;
         *     its point joins the series under the same period, told apart by `on_demand`. On a tracker
         *     whose frequency is `on_demand`, this is where every survey after the first one comes from.
         *     Debits the balance like any survey. While one is still running, answers `200` with THAT
         *     survey.
         *     A refusal never pauses the tracker: the schedule asked for nothing and keeps running.
         *     Owner only.
         */
        post: operations["surveyNow"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/trackers/{id}/pause": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Pause the measurement
         * @description Pauses the measurement; the series is kept. Recorded as a `manual` pause, which a top-up
         *     leaves as it is: it waits for `POST /trackers/{id}/start`. Owner only.
         */
        post: operations["pauseTracker"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/trackers/{id}/archive": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * File a tracker away, or bring it back
         * @description The body is the STATE you want: omitted it files the tracker away, `{"archived": false}`
         *     brings it back, and both moves answer the same when replayed. A tracker still measuring
         *     pauses in the same call, so the answer carries `status: "paused"` to say it. The sheet and
         *     the score series are kept. Owner only.
         */
        post: operations["archiveTracker"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/trackers/{id}/surveys": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        /**
         * List the surveys of the tracker chain
         * @description The surveys of the tracker chain, newest first. `panel_version` is the tracker version that
         *     ran each one (the series spans versions), and `billed_analysts` lists the AI analysts
         *     reserved on that survey, what the credit hold covered.
         */
        get: operations["listSurveys"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/trackers/{id}/scores": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        /**
         * Read the score series
         * @description The score series, one row per analyst, keyword, engine, version and period.
         */
        get: operations["getResults"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/trackers/{id}/responses": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        /**
         * Read the raw answers of one engine
         * @description The answers that succeeded, in surveys that completed. Each one carries the text the engine
         *     wrote, the sources it cited, `uncited_sources`, the pages it read to write the answer, and
         *     `searched`, whether it went to the web (`null` when undetermined, for answers measured before
         *     the field existed).
         */
        get: operations["getResponses"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/trackers/{id}/discoveries": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        /**
         * List the discovered keyword suggestions
         * @description The current suggestions, plus `dismissed`, the domains this tracker has set aside, so what
         *     was refused stays readable and a change of mind is one call away. Nothing is ever added on
         *     its own: relay the suggestions to the person, the decision is theirs.
         */
        get: operations["listKeywordDiscoveries"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/trackers/{id}/discoveries/accept": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Accept a suggestion, or a batch
         * @description Turns the domains into tracked keywords, in place, within the keyword cap. Send `domain` for
         *     one or `domains` for several, never both; the answer echoes the shape you sent, `keyword` for
         *     one and `keywords` for a batch, plus the updated tracker. A batch is all or nothing.
         *     Manager or above.
         */
        post: operations["acceptKeywordDiscovery"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/trackers/{id}/discoveries/dismiss": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Dismiss a suggestion, or a batch
         * @description Retires the domains: never proposed again on this tracker. Dismissing an already dismissed
         *     domain answers the same. Manager or above.
         */
        post: operations["dismissKeywordDiscovery"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/trackers/{id}/discoveries/restore": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Restore a dismissed domain, or a batch
         * @description Takes a domain back out of `dismissed`, so discovery may surface it again. Idempotent:
         *     restoring a domain that was not dismissed leaves it eligible. Manager or above.
         */
        post: operations["restoreKeywordDiscovery"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/projects": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List the projects of the account
         * @description The folders trackers are filed under: one per client for an agency, one per website or brand
         *     for an organization. The folders still in use come first, then the ones filed away. A tracker
         *     without a project lives under the virtual `Default` project, which has no row and no id.
         */
        get: operations["listProjects"];
        put?: never;
        /**
         * Create a project
         * @description Creates a folder. The canon carried at creation is recorded as version 1. When the name is
         *     already taken (case, accents and spacing do not make two different names), `409
         *     project_exists` carries the existing project, so reuse its id. Manager or above.
         */
        post: operations["createProject"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/projects/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Rename a project
         * @description The folder keeps its id, its canon, its trackers, its surfaces and its logbook: the name
         *     shown is the only thing that changes. Sending the name it already carries answers the same.
         *     Manager or above.
         */
        patch: operations["renameProject"];
        trace?: never;
    };
    "/projects/{id}/canon": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        /**
         * Read the brand canon and its history
         * @description `canon` is the current wording and `canon_version` its number. `history` carries every
         *     version, newest first, each with the fields it touched, before and after: read it to
         *     RE-PROPAGATE a revision, since the logbook says which keys moved and when, and this says what
         *     they moved from and to.
         */
        get: operations["getCanon"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Revise the brand canon
         * @description Field by field: a sent field replaces the current wording (an empty string or `null` clears
         *     it), an omitted field is kept as is. Any actual change records the next canon version,
         *     immutable, and `version_created` says whether one was recorded; sending identical wording
         *     records nothing. The canon is meant to stay stable, so confirm with the person before
         *     calling. Manager or above.
         */
        patch: operations["updateProjectCanon"];
        trace?: never;
    };
    "/projects/{id}/archive": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * File a project away, or bring it back
         * @description The body is the STATE you want: omitted it files the project away, `{"archived": false}`
         *     brings it back, and both moves answer the same when replayed. Nothing cascades: the trackers
         *     filed under it keep their status and keep measuring, and the answer carries `tracker_count`,
         *     how many are still filed under it. Manager or above.
         */
        post: operations["archiveProject"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/projects/{id}/link-targets": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        /**
         * Read the addresses of the brand a third-party link can point to
         * @description `derived` is what is already covered from work done elsewhere, each row with its `source`:
         *     `canon` (the canonical website) or `surface` (a page of the surface registry). `free` is what
         *     has been set on the project on top of those. Read it before setting anything: an address
         *     already derived needs no entry of its own.
         */
        get: operations["getLinkTargets"];
        /**
         * Set the free addresses of the brand
         * @description The addresses that are neither the canon website nor a surface: a satellite domain kept
         *     outside the registry, a tracking link, a partner page. They are set ONCE for the project and
         *     serve every line of the corroboration registry, present and future. The list REPLACES the
         *     previous one, and the answer returns what the project now holds, derived addresses included.
         *     An empty list keeps the derived ones. Manager or above.
         */
        put: operations["setLinkTargets"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/projects/{id}/surfaces": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        /**
         * List the surface registry of a project
         * @description The pages about the brand where the customer has the final say, each with the derived canon
         *     status of the surface and the measured authority of the domain it sits on.
         */
        get: operations["listSurfaces"];
        put?: never;
        /**
         * Register a surface
         * @description Registers one from its `url` alone: the `type` and the `label` are DERIVED from the address,
         *     so an agent has no superfluous decision to make. Send `type` or `label` only to correct a
         *     derivation. The surface is born never aligned. Manager or above.
         */
        post: operations["createSurface"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/surfaces/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Take a surface out of the registry
         * @description The surface leaves the registry and everything derived from it: the canon statuses, the quest
         *     file, the counts, the curve annotations. Its sheet and its alignment journal are kept as they
         *     are, and `POST /surfaces/{id}/restore` brings the surface back with them. Idempotent.
         *     Manager or above.
         */
        delete: operations["deleteSurface"];
        options?: never;
        head?: never;
        /**
         * Update the registry sheet of a surface
         * @description Only the fields you send change, and a sent `languages` list replaces the previous one.
         *     `label` and `notes` clear on an empty string or `null`; the `url` never clears, so `null`
         *     leaves it as it was. Languages ARE the columns of the checklist, so a sheet edit can move
         *     which cells are read: the columns that leave the model come back in
         *     `dropped_checklist_columns`, always present, and their cells stay stored. No journal line is
         *     ever written here. Manager or above.
         */
        patch: operations["updateSurface"];
        trace?: never;
    };
    "/surfaces/{id}/restore": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Bring a surface back to the registry
         * @description Brings it back with its sheet and its alignment journal. Idempotent. Manager or above.
         */
        post: operations["restoreSurface"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/surfaces/{id}/checklist": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Verify, set aside or clear checklist cells
         * @description Three moves per cell. VERIFY (`done` true, or nothing sent): the item is constated on the
         *     page, and a canon-kind item is stamped with the current version and wording. SET ASIDE
         *     (`dismissed` true plus a short `reason`): the item does not apply on THIS surface; it leaves
         *     the denominator, survives canon revisions, and is undone by sending `dismissed` false. CLEAR
         *     (`done` false): the cell returns to blank. Only the cells you send change. The batch is all
         *     or nothing, so a verification pass is never half recorded. The aligned status derives from
         *     the cells of `checklist.required`. Manager or above.
         */
        patch: operations["tickSurfaceChecklist"];
        trace?: never;
    };
    "/surfaces/{id}/checks": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Add a check of your own to the checklist of a surface
         * @description A requirement the customer holds on THAT page, in their words, REQUIRED for it to count as
         *     aligned. `label` is the only field due. `restates_canon` is the one judgement to make: true
         *     when the check restates the WORDING of the canon, so its verification perishes when the
         *     wording moves; false, the default, when it constates anything else. Sending the same label
         *     again returns the check already there and brings it back from the trash if it slept there
         *     (`201` on creation, `200` otherwise). A surface holds up to twenty checks of your own.
         *     Manager or above.
         */
        post: operations["addSurfaceCheck"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/surfaces/{id}/checks/{key}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
                /**
                 * @description The key of a check of your own. It derives from the label at birth and then freezes, being
                 *     the coordinate of the cells already recorded.
                 */
                key: components["parameters"]["CheckKey"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Take a check of your own out of the checklist
         * @description It leaves the checklist and stops holding the page short of aligned, while the definition and
         *     its cells are kept, read back in `checklist.custom` with `deleted` true. Manager or above.
         */
        delete: operations["deleteSurfaceCheck"];
        options?: never;
        head?: never;
        /**
         * Correct a check of your own
         * @description Its label, and whether it restates the canon. The key never moves, being the coordinate of
         *     the cells already recorded, so renaming keeps every tick. Manager or above.
         */
        patch: operations["updateSurfaceCheck"];
        trace?: never;
    };
    "/surfaces/{id}/checks/{key}/restore": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
                /**
                 * @description The key of a check of your own. It derives from the label at birth and then freezes, being
                 *     the coordinate of the cells already recorded.
                 */
                key: components["parameters"]["CheckKey"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Bring a check of your own back to the checklist
         * @description Brings it back with the cells it had. Manager or above.
         */
        post: operations["restoreSurfaceCheck"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/surfaces/{id}/convert-to-corroboration": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Move a page to the corroboration registry
         * @description For a line filed on the wrong side, or a page whose final say moved to someone else. Nothing
         *     is retyped: `url`, `label` and `notes` travel, and the publication date stays unknown rather
         *     than guessed. The surface goes to the trash with its alignment journal, and the reverse move
         *     exists, so a replay finds the same line instead of duplicating it (`201` on creation, `200`
         *     when the page already slept in the registry and was put back live). Manager or above.
         */
        post: operations["convertSurfaceToCorroboration"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/projects/{id}/corroborations": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        /**
         * List the corroboration registry of a project
         * @description The pages about the brand where someone else has the final say, each with its exact address,
         *     live ones first. Recording is DECLARING: a corroboration carries its `domain` as a plain
         *     string, and it can sit on a domain no survey has ever cited. To see whether that source is on
         *     the Atlas, search it with `GET /sources?domain=`.
         */
        get: operations["listCorroborations"];
        put?: never;
        /**
         * Record a corroboration
         * @description Records one from its `url` alone, the exact page and never the home page of the site: the
         *     `domain` and the `label` are DERIVED from the address. Record a page you have actually read:
         *     it is a statement of fact, so confirm with the person first. Manager or above.
         */
        post: operations["createCorroboration"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/projects/{id}/corroborations/monitoring": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Set the watching cadence of the whole registry
         * @description Sets the cadence in one move, `off` to stop it. Arming covers the live readable lines,
         *     stopping never refuses, and the answer carries the count covered, so nothing has to be
         *     re-listed. Manager or above.
         */
        post: operations["setRegistryMonitoring"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/corroborations/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the corroboration. */
                id: components["parameters"]["CorroborationId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update the sheet of a corroboration
         * @description Only the fields you send change. `label` and `notes` clear on an empty string or `null`, and
         *     a cleared label goes back to the derived one; `published_on` clears the same way; the `url`
         *     never clears, so `null` leaves it as it was. Correcting the `url` ALWAYS recomputes the
         *     `domain`. `monitoring` arms the automatic watching of the line: it states a STATE, so
         *     re-sending a value changes nothing, and it evaluates on the sheet as it lands. Manager or
         *     above.
         */
        patch: operations["updateCorroboration"];
        trace?: never;
    };
    "/corroborations/{id}/verify": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the corroboration. */
                id: components["parameters"]["CorroborationId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Read the page now, on demand
         * @description One pass refreshes the two findings of the line, dated, and every line carries the latest
         *     result as `page_check`. On the MENTION: the passage around the brand is archived on the line,
         *     and when a change has been found, `excerpt_before` carries the passage as it stood before
         *     `changed_at`. On the LINK: every link of the page towards an address of the brand, each with
         *     its rel tokens, its anchor text and its target. Free of charge. Manager or above.
         */
        post: operations["verifyCorroboration"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/corroborations/{id}/archive": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the corroboration. */
                id: components["parameters"]["CorroborationId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Record that the page is gone, or put it back live
         * @description The body is the STATE you want: omitted it records that the page is gone, `{"archived":
         *     false}` puts it back live, and replaying it never undoes what it just did. The line and its
         *     history stay, because "they talked about us from March to July" is information. A recording
         *     mistake is fixed with a PATCH. Manager or above.
         */
        post: operations["archiveCorroboration"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/corroborations/{id}/convert-to-surface": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the corroboration. */
                id: components["parameters"]["CorroborationId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Move a page to the surface registry
         * @description When the customer has, or takes, the final say on it: their own profile filed on the wrong
         *     side, or a source that became a reliable channel. Nothing is retyped: `url`, `label` and
         *     `notes` travel, the publication date is copied into the notes, the type derives from the
         *     address. A replay finds the same line instead of duplicating it (`201` on creation, `200`
         *     when the page already slept in the surface registry and was brought back). Manager or above.
         */
        post: operations["convertCorroborationToSurface"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/projects/{id}/corroboration-candidates": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        /**
         * List the pages an engine showed the brand on
         * @description The MENTIONS an engine has shown the brand in: pages found in the text the engine itself
         *     returned next to each address, read from raw payloads already in store over the latest
         *     surveys (`surveys_scanned` says how many). Each row carries no id, because the list is
         *     recomputed on every read. `matched_by` is the strength of the proof, and `suggested` names
         *     the registry the filing is proposed in: it is a suggestion, never a filing, and the customer
         *     decides. To accept one, record it with `POST /projects/{id}/corroborations`.
         */
        get: operations["listCorroborationCandidates"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/projects/{id}/corroboration-candidates/dismiss": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Refuse a candidate by its address
         * @description That page stops being proposed for this project, and `dismissed` set to `false` lets it be
         *     proposed again. Nothing is created or deleted, and both moves are idempotent. Manager or
         *     above.
         */
        post: operations["dismissCorroborationCandidate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/projects/{id}/logbook": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        /**
         * Read the logbook of a project
         * @description The composed timeline, newest first. Suite moves are derived from the product itself (the
         *     canon moved to a version, a surface was marked aligned, a corroboration was recorded): they
         *     appear on their own, carry no id, and are read-only. Manual entries are the actions the
         *     customer records, freely editable. Every move also lands as an annotation on the citation
         *     curves of the trackers of the project.
         */
        get: operations["getLogbook"];
        put?: never;
        /**
         * Record an action in the logbook
         * @description `occurred_at` is the date the action HAPPENED, past dates welcome: when the person says
         *     "yesterday" or "last week", compute that date and pass it. The call is idempotent on
         *     `(project, quest_id, label, occurred_at)`: send it again and you get the entry already
         *     recorded, with `200` instead of `201`. Without `occurred_at`, the same label sent again within
         *     ten minutes is read as that same retry. When the twin is one that had been taken out, it comes
         *     back rather than being written a second time, and `restored` is `true` in the answer.
         */
        post: operations["createLogbookEntry"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/logbook/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the logbook entry. Suite moves carry no id. */
                id: components["parameters"]["LogbookEntryId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Take a manual entry out of the logbook
         * @description The entry leaves the logbook, along with the annotation it placed on the curves, and waits in
         *     the trash: `GET /projects/{id}/logbook?deleted=only` lists what is out and `POST
         *     /logbook/{id}/restore` brings one back. Idempotent. Do it when the person asked for it: it is
         *     their logbook.
         */
        delete: operations["deleteLogbookEntry"];
        options?: never;
        head?: never;
        /**
         * Correct a manual entry
         * @description Field by field: only the fields you send change (empty `notes` clear them; the `label` never
         *     clears, so `null` leaves it as it was). `quest_id` files an entry under a quest after the
         *     fact, and `null` files it back under the project alone: it states a state, so it replays
         *     safely both ways.
         */
        patch: operations["updateLogbookEntry"];
        trace?: never;
    };
    "/logbook/{id}/restore": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the logbook entry. Suite moves carry no id. */
                id: components["parameters"]["LogbookEntryId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Bring an entry back to the logbook
         * @description Brings it back with its annotation. Idempotent.
         */
        post: operations["restoreLogbookEntry"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/quests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read the quest file
         * @description What there is to do for the GEO work, newest first, every active project by default. Each
         *     quest carries `journal_entries` and `last_entry_at`, how many actions were recorded against
         *     it and when the last one happened; the entries themselves are read with `GET
         *     /projects/{id}/logbook?quest_id=`. The open file also carries `pending`, the work the
         *     measurement itself is holding for review, composed on every read so it empties on its own as
         *     the moves are made.
         */
        get: operations["listQuests"];
        put?: never;
        /**
         * Add a quest
         * @description `project_id` travels in the body: the file is account-wide, the project is data. The call is
         *     idempotent on `(project, title)` while the quest is open: send it again and you get the quest
         *     already in the file, with `200` instead of `201`. A closed quest with the same title does not
         *     block: doing the move again later is a new quest with its own history.
         */
        post: operations["createQuest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/quests/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the quest. */
                id: components["parameters"]["QuestId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Correct a quest
         * @description Field by field: only the fields you send change (empty `notes` clear them; the `title` never
         *     clears, so `null` leaves it as it was). The status moves through its own calls.
         */
        patch: operations["updateQuest"];
        trace?: never;
    };
    "/quests/{id}/complete": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the quest. */
                id: components["parameters"]["QuestId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Set a quest done
         * @description The move happened. Replayable; the last move is what the file remembers.
         */
        post: operations["completeQuest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/quests/{id}/dismiss": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the quest. */
                id: components["parameters"]["QuestId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Set a quest aside
         * @description Replayable, and the quest stays in the closed history.
         */
        post: operations["dismissQuest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/quests/{id}/reopen": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the quest. */
                id: components["parameters"]["QuestId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Put a closed quest back in the file
         * @description Sheet and dates intact, `closed_at` cleared: the same quest resumes, with its own history.
         *     Replayable.
         */
        post: operations["reopenQuest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/competitor-scans": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List the competitor scans of the account
         * @description The scans of the account, newest first, without their list of places.
         */
        get: operations["listCompetitorScans"];
        put?: never;
        /**
         * Prepare a competitor scan, as a draft
         * @description Prepares a scan on a basket of up to 5 companies of the same market, as a DRAFT: the answer
         *     carries the questions it derived for you to read, and the amount it would cost as
         *     `estimated_cost_minor`. Each subject needs a `website`, since a whole domain found in a page
         *     is what tells two companies with the same name apart. Three companies or more and the places
         *     rank by recurrence, by how many of the basket each one covers. Manager or above.
         */
        post: operations["createCompetitorScan"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/competitor-scans/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the competitor scan. */
                id: components["parameters"]["CompetitorScanId"];
            };
            cookie?: never;
        };
        /**
         * Read one scan and its accumulated list of places
         * @description Every place holds `subjects`, the number of the basket corroborated there, its `reach` (the
         *     way in), the `ai_authority` of the domain, its exact `pages`, and `client_present`, which
         *     says whether the account already recorded a corroboration there. The list ACCUMULATES over
         *     every check, deduplicated by URL, so `seen_in_checks` counts checks and never citations.
         *     `controlled` is what each company publishes on its own site, and `rivals` the competitive set
         *     the engine names. To act on a place, add a quest with its URL.
         */
        get: operations["getCompetitorScan"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Reword the questions of a draft, or set its rescan cadence
         * @description `questions` is the list of the ones to KEEP with the text to ask, an omitted `text` keeping
         *     the current one; a question of the scan left out of the list is removed, and
         *     `estimated_cost_minor` follows it. `rescan_cadence` set to `weekly` or `monthly` runs the
         *     scan again on that cadence, `null` stops it: it states a state, and replays safely both ways.
         *     Manager or above for the questions, owner for the cadence.
         */
        patch: operations["updateCompetitorScan"];
        trace?: never;
    };
    "/competitor-scans/{id}/start": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the competitor scan. */
                id: components["parameters"]["CompetitorScanId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Arm a competitor scan
         * @description The engine is asked and the balance is debited by `estimated_cost_minor`, so name the amount
         *     to the person first. Replaying it answers with the scan already armed. Owner only.
         */
        post: operations["startCompetitorScan"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sources": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List the Atlas of sources
         * @description The map of the sources the AIs cite when they answer your trackers. Every entry is a
         *     registrable domain, so `fr.wikipedia.org` and `en.wikipedia.org` are one and the same source.
         *     The Atlas you read lists the sources your own surveys surfaced, and it grows as you measure
         *     more; the AI Authority scale stays computed across every measurement Epovest runs, which is
         *     what makes a 61 mean the same thing on your Atlas as on anyone else's.
         */
        get: operations["listSources"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sources/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the source on the Atlas. */
                id: components["parameters"]["SourceId"];
            };
            cookie?: never;
        };
        /**
         * Read one source by its id
         * @description The same entry the list carries.
         */
        get: operations["getSource"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sources/{id}/channels": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the source on the Atlas. */
                id: components["parameters"]["SourceId"];
            };
            cookie?: never;
        };
        /**
         * Read the channels behind a source
         * @description The channels that published the videos the AIs cited when answering your questions. The order
         *     is the measure: how many of your questions the channel came back on, then videos, then
         *     citations, so a channel that answers two of your questions with one well-titled video sits
         *     above a busy channel cited twice on the same one. `you_are_there` is read from the
         *     corroborations this account has recorded on that channel or on one of its videos.
         */
        get: operations["listSourceChannels"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/account": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read the settings of the account
         * @description The legal name, the billing country, the postal address and the intra-EU VAT number, plus the
         *     language we write to the account in and the time zone its hours are shown in. Read before you
         *     write: only the fields you send change, so this answer is what tells you the value of
         *     everything you are leaving alone. `language` and `timezone` always come back with the value
         *     in force, `en` and `UTC` by default.
         */
        get: operations["getAccountSettings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Change the settings of the account
         * @description Only the fields you send change. `billing_country`, `billing_address` and
         *     `intra_eu_vat_number` clear when you send `null`; `name`, `language` and `timezone` keep their
         *     value on `null`, so name the language or the time zone you want. A postal address and a VAT
         *     number travel with `billing_country`: send the country in the same call, and the VAT number
         *     goes with an EU country. What you write applies to the invoices issued from then on. Writing
         *     the billing identity is owner only. Signing in is set up in the app: the email address, the
         *     password and the second factor are confirmed there by the person themselves.
         */
        patch: operations["updateAccountSettings"];
        trace?: never;
    };
    "/credits": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read the prepaid credit balance
         * @description Epovest is prepaid: measurement debits a credit balance. Credits never expire, and reading
         *     stays open: an account reads its whole series whenever it comes back, however long it has
         *     been idle, and spends the balance it already has. `suggested_topups` carries three amounts
         *     derived from the monthly pace of the account, worth one, three and six months of it: take one
         *     of these when the person leaves the amount to you.
         */
        get: operations["getCredits"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/credits/topup": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Prepare a top-up and return the hosted payment link
         * @description Emits the top-up invoice and returns the hosted payment page: nothing is charged by the call
         *     itself. Hand `payment_url` to the person; they approve the amount there, and once they pay,
         *     the balance updates on its own and the trackers that ran out of credit resume. The amount
         *     goes in one of two units, one per speaker: send exactly one of them, and a key set to `null`
         *     counts as absent. Amounts are always in the wallet currency of the account, which `GET
         *     /credits` gives. The response echoes the amount in both units. Owner only.
         */
        post: operations["topupCredits"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/usage": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read what the account has spent
         * @description `GET /credits` says what is left to spend; this says what has been spent, and on what: the
         *     ledger entries, plus the same amounts by month, by cost line, by project and by tracker. The
         *     amounts outside `by_month` are a cumulative total over `period`, never a monthly figure, so
         *     quote the period alongside the amount. `this_month_forecast` is the month in progress: report
         *     it as a forecast, never as spend.
         */
        get: operations["getUsage"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/support/messages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Write to the support team
         * @description Reaches the humans behind Epovest: report a problem, suggest an improvement, ask a question.
         *     Use it when a call refuses what should work, when something the user needs is missing, or
         *     when the user asks you to tell us something. We read every message, and early feedback shapes
         *     what gets built. The answer comes back in the same thread: read it with `GET
         *     /support/threads/{id}` and relay it to the user. Threads are shared with the members of the
         *     account, and a message written by an integration is signed as such. Sending is capped at ten
         *     messages per day per credential.
         */
        post: operations["contactSupport"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/support/threads": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List the support threads of the account
         * @description The threads of the account, most recent first.
         */
        get: operations["listSupportThreads"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/support/threads/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the support thread. */
                id: string;
            };
            cookie?: never;
        };
        /**
         * Read one thread with its messages
         * @description One thread with its messages, answers of the support team included.
         */
        get: operations["getSupportThread"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Error: {
            /** @description The slug of the refusal, stable enough to branch on without parsing the message. */
            error: string;
            /** @description A human sentence saying what happened. */
            message: string;
        };
        Pagination: {
            page: number;
            per_page: number;
            total: number;
            pages: number;
        };
        /** @description The STATE you want. Omitted, it files away; both moves answer the same when replayed. */
        ArchiveState: {
            /** @default true */
            archived?: boolean;
        };
        /**
         * @description The AI assistants the questions are asked to.
         * @enum {string}
         */
        Engine: "chatgpt" | "claude" | "gemini" | "perplexity" | "mistral" | "grok";
        /**
         * @description The pace of the surveys. `on_demand` puts the tracker on no schedule: starting it runs one survey, and every survey after that comes from `POST /trackers/{id}/survey`.
         * @enum {string}
         */
        SurveyFrequency: "monthly" | "weekly" | "daily" | "on_demand";
        /**
         * @description Repetitions of every question per engine and survey: `hd`=1, `full_hd`=3, `4k`=6, `8k`=9.
         * @enum {string}
         */
        SurveyResolution: "hd" | "full_hd" | "4k" | "8k";
        /**
         * @description `keyword_presence` and `share_of_voice` are deterministic; `sentiment` and `custom_prompt`
         *     are AI analysts, billed per analyzed response.
         * @enum {string}
         */
        AnalystType: "keyword_presence" | "share_of_voice" | "sentiment" | "custom_prompt";
        /** @enum {string} */
        MentionSentiment: "positive" | "neutral" | "negative";
        /** @enum {string} */
        TrackerStatus: "draft" | "active" | "paused" | "retired" | "abandoned";
        /**
         * @description `manual`: the measurement was stopped on purpose, and it waits for
         *     `POST /trackers/{id}/start`. `credit_exhausted`: the balance no longer covered a survey when
         *     it was due, and a top-up resumes the tracker on its own. Null on any status other than paused.
         * @enum {string|null}
         */
        PauseReason: "manual" | "credit_exhausted" | null;
        /** @enum {string} */
        SurveyStatus: "pending" | "running" | "completed" | "failed";
        /**
         * @description Derived from the address when a surface is registered: a page whose registrable domain is the
         *     canon website is `website`, a known place carries its own kind, and any other host is
         *     `other`, which carries the generic checklist.
         * @enum {string}
         */
        SurfaceType: "website" | "github" | "linkedin" | "x" | "youtube" | "wikidata" | "directory" | "app_store" | "other";
        /**
         * @description `language` is one cell per language of the surface, `site` one cell for the whole site.
         * @enum {string}
         */
        ChecklistScope: "language" | "site";
        /**
         * @description What PERISHES the tick of an item: `canon` when it restates the canon wording, so the tick
         *     perishes with it; `presence` when the tick holds until someone clears it.
         * @enum {string}
         */
        ChecklistItemKind: "canon" | "presence";
        /**
         * @description Whether someone can be asked to change the page: `available` (a contact or a process exists),
         *     `none` (nobody to ask) or `unknown` (not filled in, the default). Three states, because "no
         *     channel" and "not filled in" are two different facts.
         * @enum {string}
         */
        RequestChannel: "available" | "none" | "unknown";
        /**
         * @description The cadence of the automatic watching of a corroboration. Each executed check runs the same
         *     pass as the on-demand check and debits the prepaid balance per executed check.
         * @enum {string}
         */
        MonitoringCadence: "off" | "daily" | "weekly" | "monthly";
        /** @enum {string} */
        LogbookCategory: "content" | "technical" | "translation" | "canon" | "press" | "other";
        /**
         * @description A quest opens as `open` and closes as `done` (the move happened) or `dismissed` (the customer
         *     set it aside); both stay readable as history, and both reopen.
         * @enum {string}
         */
        QuestStatus: "open" | "done" | "dismissed";
        /** @enum {string} */
        SupportMessageKind: "problem" | "suggestion" | "question";
        /**
         * @description Which of the four questions each company gets.
         * @enum {string}
         */
        CompetitorTemplate: "about_reputation" | "about_price" | "about_customers" | "compared_alternatives";
        /**
         * @description The way in: `self_serve` to open your own page, `participate` for a forum or a community,
         *     `ask` for a third-party editorial site, `registry` when the page follows an official filing.
         * @enum {string}
         */
        PlaceReach: "self_serve" | "participate" | "ask" | "registry";
        /**
         * @description The cost line: `survey`, `ai_analyst` (the supplement of the AI analysts grafted onto a
         *     check), `competitor_scan`, `corroboration_check`, and `other` for a line not named yet, which
         *     stays visible rather than dropping out of a total.
         * @enum {string}
         */
        SpendCategory: "survey" | "ai_analyst" | "competitor_scan" | "corroboration_check" | "other";
        /** @description What one AI grants a domain over the last 30 days, 0 to 100, where 100 is the source that AI cites the most. */
        EngineAuthority: {
            engine: components["schemas"]["Engine"];
            aa: number;
        };
        /** @description The project a tracker is filed under, null for the virtual `Default` project. */
        ProjectRef: {
            /** Format: uuid */
            id?: string;
            name?: string;
        } | null;
        Keyword: {
            keyword: string;
            favorite: boolean;
        };
        Tracker: {
            /** Format: uuid */
            id: string;
            title: string;
            project: components["schemas"]["ProjectRef"];
            /** @description The name of the chain the versions of this tracker share. */
            chain: string;
            version: number;
            status: components["schemas"]["TrackerStatus"];
            engines: components["schemas"]["Engine"][];
            frequency: components["schemas"]["SurveyFrequency"];
            resolution: components["schemas"]["SurveyResolution"];
            /** @description Repetitions of every question per engine and survey, as the resolution sets them. */
            repetitions: number;
            /** @description The questions asked to the engines at every survey. */
            prompts: string[];
            keywords: components["schemas"]["Keyword"][];
            analysts: components["schemas"]["AnalystType"][];
            custom_prompt: string | null;
            /**
             * @description Suggests new keywords spotted in the answers. It works from the keywords of the tracker,
             *     so read it back here rather than assuming it took.
             */
            discovery: boolean;
            /**
             * @description Emails the account owner and managers each time a survey closes with fresh data. On by
             *     default.
             */
            notify_on_survey: boolean;
            /** @description Recalculated from the configuration on every read, in minor units of `currency`. */
            cost_per_survey_minor: number;
            /** @description What a month at this configuration consumes. `0` on an `on_demand` tracker, which is the true figure: nothing runs on a pace, and `cost_per_survey_minor` is what one reading costs. */
            monthly_estimate_minor: number;
            /** @description The wallet currency of the account. */
            currency: string;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            activated_at: string | null;
            /**
             * Format: date-time
             * @description When the next survey runs. A past instant means within the hour; null when there is no
             *     date to give, which is a tracker whose measurement is stopped and which carries no chosen
             *     date, one whose first survey runs at start, a retired version, or an `on_demand` tracker,
             *     whose next survey is a call rather than a date. A PAUSED tracker with a date set for
             *     later carries it: that is when the measurement comes back once it is started.
             */
            next_survey_at: string | null;
            pause_reason: components["schemas"]["PauseReason"];
            /**
             * @description The FOLDER, next to the measurement rather than inside it: a filed tracker keeps its
             *     status, and `GET /trackers` lists the ones still followed first.
             */
            archived: boolean;
            /** Format: date-time */
            archived_at: string | null;
        };
        TrackerCreate: {
            /** @description Display name. */
            title: string;
            /** @description The questions asked to the engines at every survey, phrased as a customer would ask them. */
            prompts: string[];
            engines: components["schemas"]["Engine"][];
            frequency: components["schemas"]["SurveyFrequency"];
            resolution: components["schemas"]["SurveyResolution"];
            /** @description Names to detect in the answers, as `"Name"` or `{"keyword": "Name", "favorite": true}`. */
            keywords?: (string | components["schemas"]["Keyword"])[];
            analysts?: components["schemas"]["AnalystType"][];
            /** @description The instruction of the `custom_prompt` analyst; it comes with it. */
            custom_prompt?: string;
            /**
             * @description Suggests new keywords spotted in the answers. It works from keywords, so send
             *     `keywords[]` alongside, and check `discovery` in the answer.
             */
            discovery?: boolean;
            /** @default true */
            notify_on_survey?: boolean;
            /**
             * @description When the first survey runs, ISO 8601 with a date AND a time (`2026-08-01T09:00`), strictly
             *     in the future, read as UTC without an offset. Omitted, the first survey runs at start.
             *     Sent on a PAUSED tracker it is kept and read back like anywhere else, and it is what makes
             *     the next start wait instead of surveying right away. It goes with a frequency that has a
             *     pace: sent alongside `on_demand` it answers `422`, and `POST /trackers/{id}/survey` is the
             *     move it was reaching for.
             */
            next_survey_at?: string;
            /** @description The UUID of a project of the account, or `default` for none. Omitted, the tracker files under Default. */
            project_id?: string;
        };
        /** @description Every field of the creation, all optional; a sent list replaces the previous one entirely. */
        TrackerUpdate: {
            /** @description Display name. */
            title?: string;
            /** @description The questions asked to the engines at every survey, phrased as a customer would ask them. */
            prompts?: string[];
            engines?: components["schemas"]["Engine"][];
            frequency?: components["schemas"]["SurveyFrequency"];
            resolution?: components["schemas"]["SurveyResolution"];
            /** @description Names to detect in the answers, as `"Name"` or `{"keyword": "Name", "favorite": true}`. */
            keywords?: (string | components["schemas"]["Keyword"])[];
            analysts?: components["schemas"]["AnalystType"][];
            /** @description The instruction of the `custom_prompt` analyst; it comes with it. */
            custom_prompt?: string;
            /**
             * @description Suggests new keywords spotted in the answers. It works from keywords, so send
             *     `keywords[]` alongside, and check `discovery` in the answer.
             */
            discovery?: boolean;
            /** @default true */
            notify_on_survey?: boolean;
            /**
             * @description When the first survey runs, ISO 8601 with a date AND a time (`2026-08-01T09:00`), strictly
             *     in the future, read as UTC without an offset. Omitted, the first survey runs at start.
             *     Sent on a PAUSED tracker it is kept and read back like anywhere else, and it is what makes
             *     the next start wait instead of surveying right away. It goes with a frequency that has a
             *     pace: sent alongside `on_demand` it answers `422`, and `POST /trackers/{id}/survey` is the
             *     move it was reaching for.
             */
            next_survey_at?: string;
            /** @description The UUID of a project of the account, or `default` for none. Omitted, the tracker files under Default. */
            project_id?: string;
        };
        Survey: {
            /** Format: uuid */
            id: string;
            /** Format: date */
            period_start: string;
            status: components["schemas"]["SurveyStatus"];
            /** @description The tracker version that ran it, the series spanning versions. */
            panel_version: number;
            /** @description True when the survey was asked for on the tracker rather than run by the cadence. */
            on_demand: boolean;
            /** Format: date-time */
            requested_at: string | null;
            /** Format: date-time */
            started_at: string | null;
            /** Format: date-time */
            completed_at: string | null;
            /**
             * @description The AI analysts reserved on that survey, snapshotted at creation, what the credit hold
             *     covered. Empty when none.
             */
            billed_analysts: components["schemas"]["AnalystType"][];
        };
        Score: {
            analyst: components["schemas"]["AnalystType"];
            keyword: string;
            favorite: boolean;
            engine: components["schemas"]["Engine"];
            panel_version: number;
            /** Format: date */
            period_start: string;
            on_demand: boolean;
            citation_rate: number | null;
            weighted_score: number | null;
            share_of_voice: number | null;
            /** @description The counts of the sentiment analyst, present on its rows. */
            sentiment: {
                positive?: number;
                neutral?: number;
                negative?: number;
            } | null;
            runs_counted: number;
            /** Format: date-time */
            computed_at: string;
        };
        ResponseSource: {
            url: string;
            domain: string;
            position: number | null;
        };
        ResponseMention: {
            keyword: string;
            rank: number | null;
            linked: boolean;
            sentiment: components["schemas"]["MentionSentiment"] | null;
        };
        EngineResponse: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            survey_id: string;
            /** Format: date */
            period_start: string;
            on_demand: boolean;
            panel_version: number;
            engine: components["schemas"]["Engine"];
            question: string;
            repetition: number;
            model: string | null;
            /** Format: date-time */
            responded_at: string | null;
            response_text: string | null;
            /**
             * @description Whether the engine went to the web to write the answer. Null when undetermined, for
             *     answers measured before the field existed.
             */
            searched: boolean | null;
            /** @description The pages the engine cited. */
            sources: components["schemas"]["ResponseSource"][];
            /** @description The pages the engine read to write the answer without citing them. */
            uncited_sources: components["schemas"]["ResponseSource"][];
            mentions: components["schemas"]["ResponseMention"][];
            /** @description The full engine payload. Present when `include=raw` was asked for. */
            raw_response?: unknown;
        };
        KeywordDiscovery: {
            domain: string;
            /** @description How many times that domain appeared, recomputed on every read. */
            sources: number;
            /** @description The name the domain would be tracked under. */
            keyword: string;
        };
        /**
         * @description Send `domain` for one, or `domains` for several, never both. A batch is all or nothing, so
         *     you never have to guess which half took. The answer echoes the shape you sent.
         */
        DomainOrDomains: {
            domain: string;
        } | {
            domains: string[];
        };
        /**
         * @description The brand identity sheet: the text every publication reuses as is, so all mentions tell the
         *     same entity. It lives in ONE language per project, its canonical language, and the facts are
         *     language-NEUTRAL and identical everywhere.
         */
        Canon: {
            one_liner: string | null;
            short: string | null;
            long: string | null;
            category: string | null;
            /** @description The canonical language, a short code like `en` or `pt-br`. Null when never declared. */
            language: string | null;
            /**
             * @description The ordered list of distinctive claims, written in the canonical language, meant to be
             *     hammered so the engines bring them up on their own: facts that hold and can be
             *     corroborated.
             */
            perks: string[];
            /**
             * @description The canonical address that identifies the entity, ONE URL only. A bare domain completes
             *     to https, and a trailing slash is dropped.
             */
            website: string | null;
            /**
             * @description The registered name of the company that operates the brand, with its jurisdiction when it
             *     is stated: the name the AIs cross-read to anchor the entity.
             */
            legal_name: string | null;
            address: string | null;
            phone: string | null;
            whatsapp: string | null;
            email: string | null;
        };
        /**
         * @description The canon, field by field. A sent field replaces the current wording, an empty string or
         *     `null` clears it, and an omitted field is kept as is.
         */
        CanonFields: {
            canon_one_liner?: string | null;
            canon_short?: string | null;
            canon_long?: string | null;
            canon_category?: string | null;
            canon_language?: string | null;
            canon_perks?: string[] | null;
            canon_website?: string | null;
            canon_legal_name?: string | null;
            canon_address?: string | null;
            canon_phone?: string | null;
            canon_whatsapp?: string | null;
            canon_email?: string | null;
        };
        CanonVersion: {
            version: number;
            author: string | null;
            /** Format: date-time */
            created_at: string;
            /** @description True on version 1, which has nothing before it. */
            initial: boolean;
            /**
             * @description One entry per field that version touched, with the raw values: `perks` comes back as its
             *     ordered list and `language` as its short code. `before` is the wording the version
             *     replaced, which is the string to find on a page that still carries it.
             */
            changes: {
                field: string;
                before: unknown;
                after: unknown;
            }[];
        };
        Project: {
            /** Format: uuid */
            id: string;
            name: string;
            canon: components["schemas"]["Canon"];
            canon_version: number | null;
            /** @description The free addresses of the brand set on the project, the ones read by `GET /projects/{id}/link-targets`. */
            link_targets: string[];
            archived: boolean;
            /** @description How many trackers are still filed under it. */
            tracker_count: number;
            /** Format: date-time */
            created_at: string;
        };
        ProjectEnvelope: {
            project: components["schemas"]["Project"];
        };
        LinkTargets: {
            /** @description What is already covered from work done elsewhere. */
            derived: {
                url: string;
                /** @enum {string} */
                source: "canon" | "surface";
            }[];
            /** @description What has been set on the project on top of the derived ones. */
            free: string[];
        };
        /**
         * @description A verified cell carries `{state, kind, canon_version, fresh, at, by}`, a set-aside one
         *     `{state, kind, reason, at, by}`.
         */
        ChecklistCell: {
            /** @enum {string} */
            state?: "verified" | "dismissed";
            kind?: components["schemas"]["ChecklistItemKind"];
            /** @description The canon version whose wording the verification restated. */
            canon_version?: number | null;
            /** @description Whether the verification still holds at the current wording. */
            fresh?: boolean;
            reason?: string;
            /** Format: date-time */
            at?: string;
            by?: string | null;
        };
        CustomCheck: {
            key: string;
            label: string;
            scope: components["schemas"]["ChecklistScope"];
            restates_canon: boolean;
            deleted: boolean;
            /** Format: date-time */
            deleted_at: string | null;
            /** Format: date-time */
            created_at: string;
        };
        Checklist: {
            /** @description The template of the type, with stable keys such as `title_tag` or `llms_txt`, followed by the checks the customer added of their own. */
            items: string[];
            /** @description The items that are site-wide, one cell for the whole site, under the `site` column. */
            site_items: string[];
            /** @description The kind of each item. */
            kinds: {
                [key: string]: components["schemas"]["ChecklistItemKind"];
            };
            /**
             * @description What HOLDS the status: the canon items of the template plus every check of the customer,
             *     whatever its kind. Read this list rather than deducing from `kinds`.
             */
            required: string[];
            /** @description The definitions of the checks of the customer, the ones taken out included. */
            custom: components["schemas"]["CustomCheck"][];
            /** @description The flat view of the verified items, per column. */
            state: {
                [key: string]: string[];
            };
            /** @description The detail of each cell, per column then per item. */
            cells: {
                [key: string]: {
                    [key: string]: components["schemas"]["ChecklistCell"];
                };
            };
            /**
             * @description What holds at the current wording, over the cells that are not set aside, with the
             *     set-aside ones counted apart.
             */
            progress: {
                done: number;
                total: number;
                dismissed: number;
            };
        };
        /**
         * @description The join with the Atlas: what the AIs grant the DOMAIN the page sits on. An AI absent from
         *     `engines` has not cited the domain lately, and a `source_id` of null says the domain is not
         *     on the map of this account, which grows as you measure more.
         */
        DomainAuthority: {
            /**
             * @description The registrable domain read from the address by the same normalisation as the map; `null`
             *     when the address carries none.
             */
            domain: string | null;
            /** Format: uuid */
            source_id: string | null;
            engines: components["schemas"]["EngineAuthority"][];
            /** Format: date */
            last_detected_on: string | null;
        };
        Surface: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            project_id: string;
            type: components["schemas"]["SurfaceType"];
            url: string;
            label: string | null;
            /** @description Short language codes. They ARE the columns of the checklist. */
            languages: string[];
            notes: string | null;
            /**
             * @description Derived on read from the checklist cells that hold it, the ones listed in
             *     `checklist.required`: `aligned` (every required cell not set aside is verified at the
             *     current wording), `needs_update` (a verification is missing or stale), `never_aligned`
             *     (none exists yet).
             * @enum {string}
             */
            status: "aligned" | "needs_update" | "never_aligned";
            /** @description The last journal line. */
            alignment: {
                canon_version?: number;
                /** Format: date-time */
                aligned_at?: string;
                author?: string | null;
            } | null;
            checklist: components["schemas"]["Checklist"];
            domain_authority: components["schemas"]["DomainAuthority"];
            deleted: boolean;
            /** Format: date-time */
            deleted_at: string | null;
            /** Format: date-time */
            created_at: string;
        };
        SurfaceEnvelope: {
            surface: components["schemas"]["Surface"];
        };
        SurfaceCheckEnvelope: {
            surface: components["schemas"]["Surface"];
            /** @description The key of the check, which freezes at birth. */
            check: string;
        };
        /**
         * @description A column that left the model after a sheet edit. Its cells stay stored, so declaring that
         *     language again brings them back.
         */
        DroppedChecklistColumn: {
            language: string;
            verified: number;
            dismissed: number;
        };
        ChecklistTick: {
            /** @description One of `checklist.items`, the template of the type plus the checks of the customer. */
            item: string;
            /**
             * @description One of the columns of `checklist.state`. A site-wide item is one cell for the whole site,
             *     so it goes without a language, and a surface with a single column can leave it out.
             */
            language?: string | null;
            /** @description True or omitted verifies the item; false clears the cell. */
            done?: boolean | null;
            /** @description True sets the item aside, with a `reason` due; false brings it back. */
            dismissed?: boolean | null;
            /** @description The short wording of why the item does not apply on this surface. */
            reason?: string | null;
        };
        /** @description One link of the page towards an address of the brand. */
        LinkSighting: {
            url?: string;
            kind?: string | null;
            anchor?: string | null;
            /** @description The rel tokens of the link, among `nofollow`, `sponsored` and `ugc`. */
            rel?: string[];
            html_target?: string | null;
            title?: string | null;
            in_main_content?: boolean | null;
            nature?: string | null;
            final_url?: string | null;
            hops?: number | null;
            final_status?: number | null;
            /** Format: date-time */
            first_seen?: string;
            /** Format: date-time */
            last_seen?: string;
            /** Format: date-time */
            changed_at?: string | null;
        };
        /** @description The latest reading of the page, refreshed by `POST /corroborations/{id}/verify` and by the watching cadence. */
        PageCheck: {
            /** @enum {string} */
            readability: "pending" | "html" | "unreadable" | "blocked" | "unreachable" | "no_page";
            /** Format: date-time */
            checked_at: string | null;
            http_status: number | null;
            /**
             * @description The finding on the passage around the brand: `unchanged`, `changed` (the passage moved,
             *     worth re-reading), `figures` (it moved on NUMBERS only, such as a rank or a counter, so
             *     `changed_at` stays where it was) or `gone` (the page did not answer).
             */
            mention: {
                /** @enum {string|null} */
                finding?: "unchanged" | "changed" | "figures" | "gone" | null;
                excerpt?: string | null;
                /**
                 * @description The passage as it stood BEFORE `changed_at`, so comparing the two texts says what
                 *     moved without reading the whole page again.
                 */
                excerpt_before?: string | null;
                /** @description The version of the extraction that produced the excerpt. */
                extractor?: number | null;
                /** Format: date-time */
                changed_at?: string | null;
            };
            /** @description The finding on the links of the page towards the addresses of the brand. */
            link: {
                /** @enum {string} */
                finding?: "unchanged" | "changed" | "gone" | "none";
                changes?: unknown[];
                outbound?: number | null;
                noindex?: boolean | null;
                page_nofollow?: boolean | null;
                canonical_elsewhere?: string | null;
                links?: components["schemas"]["LinkSighting"][];
            } | null;
        };
        Corroboration: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            project_id: string;
            /** @description The exact page. */
            url: string;
            /**
             * @description The registrable domain the page sits on, derived from the address by the same normalizer
             *     as the Atlas. Correcting the `url` always recomputes it.
             */
            domain: string;
            label: string | null;
            notes: string | null;
            /**
             * Format: date
             * @description The day the page was PUBLISHED, distinct from `created_at`, the day it was recorded. It is
             *     the publication date that means something against the citation curves.
             */
            published_on: string | null;
            author: string | null;
            request_channel: components["schemas"]["RequestChannel"];
            monitoring: components["schemas"]["MonitoringCadence"];
            /**
             * @description True while the passes wait on the balance, the cadence kept: a top-up resumes them as they
             *     were.
             */
            monitoring_paused: boolean;
            archived: boolean;
            page_check: components["schemas"]["PageCheck"];
            /** Format: date-time */
            created_at: string;
        };
        CorroborationEnvelope: {
            corroboration: components["schemas"]["Corroboration"];
        };
        CorroborationCandidate: {
            url: string;
            domain: string;
            excerpt: string | null;
            /**
             * @description The strength of the proof: `website` means the full domain of the brand appears in the
             *     excerpt, which is near proof; `name` means only the name did, so read the page before
             *     recording it.
             * @enum {string}
             */
            matched_by: "website" | "name";
            engines: components["schemas"]["Engine"][];
            /** Format: date */
            seen_on: string;
            /** Format: date */
            published_on: string | null;
            /**
             * @description The registry the filing is proposed in: `surface` when the host is a known profile place,
             *     `ask` when the address looks like a listing on a place outside that catalogue, so it can
             *     be either side, and `corroboration` otherwise. On an `ask`, the test that settles it is
             *     the criterion itself: if they change that page, does the change stay?
             * @enum {string}
             */
            suggested: "surface" | "ask" | "corroboration";
            /** @description Present when the page was read. */
            page_check?: {
                result?: string | null;
                excerpt?: string | null;
                /** Format: date-time */
                checked_at?: string;
            };
        };
        /**
         * @description One move of the timeline. `source` says where it comes from and `kind` what it is; the keys
         *     below the first four depend on the kind.
         */
        LogbookItem: {
            /** @enum {string} */
            source: "tool" | "manual";
            /** @enum {string} */
            kind: "canon_version" | "surface_aligned" | "corroboration" | "corroboration_archived" | "entry";
            /**
             * Format: date-time
             * @description The date of the action. On a `corroboration` item it is the PUBLICATION date when it is
             *     known, and the recording date otherwise, `published_on` sitting right next to it so you
             *     can tell which one you are reading.
             */
            occurred_at: string;
            author: string | null;
            /**
             * Format: uuid
             * @description Manual entries only.
             */
            id?: string;
            category?: components["schemas"]["LogbookCategory"];
            /** @description Manual entries only. */
            label?: string;
            notes?: string | null;
            /**
             * Format: date-time
             * @description The day the entry was recorded.
             */
            recorded_at?: string;
            /** Format: uuid */
            quest_id?: string | null;
            /** @description The title of the quest the action moves forward. */
            quest?: string | null;
            /**
             * Format: date-time
             * @description The day the entry left the logbook.
             */
            deleted_at?: string | null;
            canon_version?: number | null;
            /**
             * @description The canon keys that revision touched: the number says the registry has work waiting,
             *     `changed` says what the work is about. Version 1 lists everything it posted.
             */
            changed?: string[];
            /** Format: uuid */
            surface_id?: string;
            surface?: string;
            /** Format: uuid */
            corroboration_id?: string;
            corroboration?: string;
            url?: string;
            domain?: string;
            /** Format: date */
            published_on?: string | null;
            archived?: boolean;
        };
        LogbookEntryEnvelope: {
            entry: components["schemas"]["LogbookItem"];
            /**
             * @description Present on a creation whose twin was an entry that had been taken out: it came back
             *     rather than being written a second time.
             */
            restored?: boolean;
        };
        Quest: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            project_id: string;
            /** @description The name of the project. */
            project: string;
            title: string;
            notes: string | null;
            status: components["schemas"]["QuestStatus"];
            author: string | null;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            closed_at: string | null;
            /** @description How many actions were recorded against this quest. */
            journal_entries: number;
            /** Format: date-time */
            last_entry_at: string | null;
        };
        QuestEnvelope: {
            quest: components["schemas"]["Quest"];
        };
        /**
         * @description The work the measurement itself is holding for review, composed on every read from the
         *     product's own registries, so it empties on its own as the moves are made.
         */
        QuestPending: {
            /** @description The surfaces whose canon moved since they were last marked aligned. */
            surfaces_to_align: {
                /** Format: uuid */
                project_id?: string;
                project?: string;
                /** Format: uuid */
                surface_id?: string;
                surface?: string;
                url?: string;
            }[];
            /**
             * @description The corroborations recorded or published BEFORE the current canon version whose request
             *     channel is not `none`, oldest first. A suggested move, never a status.
             */
            corroborations_to_refresh: {
                /** Format: uuid */
                project_id?: string;
                project?: string;
                /** Format: uuid */
                corroboration_id?: string;
                corroboration?: string;
                url?: string;
                /** Format: date */
                published_on?: string | null;
                request_channel?: components["schemas"]["RequestChannel"];
            }[];
            /** @description The lines whose last reading found the text moved, the link gone, or the page silent. */
            corroborations_to_reread: {
                /** Format: uuid */
                project_id?: string;
                project?: string;
                /** Format: uuid */
                corroboration_id?: string;
                corroboration?: string;
                url?: string;
                mention_finding?: string | null;
                link_finding?: string | null;
                /** Format: date-time */
                checked_at?: string | null;
            }[];
            /** @description The trackers with suggestions waiting; read them with `GET /trackers/{id}/discoveries`. */
            keyword_discoveries: {
                /** Format: uuid */
                tracker_id?: string;
                tracker?: string;
                /** Format: uuid */
                project_id?: string | null;
                project?: string | null;
                count?: number;
            }[];
            /**
             * @description The same entries as `GET /projects/{id}/corroboration-candidates`. They are computed per
             *     project, so the key comes with the project-scoped read.
             */
            corroboration_candidates?: components["schemas"]["CorroborationCandidate"][];
        };
        CompetitorScan: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            project_id: string;
            project: string;
            title: string;
            engine: components["schemas"]["Engine"];
            language: string;
            country: string | null;
            category: string | null;
            usage: string | null;
            /** @enum {string} */
            status: "draft" | "measuring" | "ready" | "failed";
            /** @enum {string|null} */
            rescan_cadence: "weekly" | "monthly" | null;
            checks_completed: number;
            /** @description What arming the scan spends, in minor units of the wallet currency. */
            estimated_cost_minor: number;
            subjects: {
                name?: string;
                website?: string;
                domain?: string;
            }[];
            questions: {
                /** Format: uuid */
                id?: string;
                subject?: string;
                /** @enum {string} */
                family?: "about" | "compared";
                template?: components["schemas"]["CompetitorTemplate"];
                text?: string;
            }[];
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            launched_at: string | null;
            author: string | null;
        };
        CompetitorScanEnvelope: {
            competitor_scan: components["schemas"]["CompetitorScan"];
        };
        CompetitorPlacePage: {
            url?: string;
            cited?: number;
            read?: number;
            best_position?: number | null;
            seen_in_checks?: number;
            /** Format: date */
            first_seen_on?: string | null;
            /** Format: date */
            last_seen_on?: string | null;
        };
        CompetitorScanReport: {
            checks: number;
            /** Format: date */
            measured_from: string | null;
            /** Format: date */
            measured_to: string | null;
            answers_collected: number;
            answers_with_sources: number;
            /** @description The domains the engine cited while answering about the basket, ranked by how many of it each place covers. */
            places: {
                domain?: string;
                reach?: components["schemas"]["PlaceReach"];
                /** @description How many of the basket are corroborated there. */
                subjects?: number;
                subject_names?: string[];
                ai_authority?: number | null;
                /** Format: uuid */
                source_id?: string | null;
                citations?: number;
                reads?: number;
                best_position?: number | null;
                /** @description How many checks brought the place back. The list accumulates over every check, deduplicated by URL. */
                seen_in_checks?: number;
                /** Format: date */
                first_seen_on?: string | null;
                /** Format: date */
                last_seen_on?: string | null;
                /** @description Whether the account already recorded a corroboration there. */
                client_present?: boolean;
                client_owned?: boolean;
                pages?: components["schemas"]["CompetitorPlacePage"][];
            }[];
            /** @description What each company publishes on its own site. */
            controlled: {
                subject?: string;
                domain?: string;
                page_count?: number;
                citations?: number;
                pages?: components["schemas"]["CompetitorPlacePage"][];
            }[];
            /** @description The competitive set the engine names. */
            rivals: {
                domain?: string;
                subjects?: number;
                subject_names?: string[];
            }[];
        };
        Source: {
            /** Format: uuid */
            id: string;
            /** @description The registrable domain, so a hosting platform counts as one source rather than one per author. */
            domain: string;
            /** @description Which engines cite this source, and what it weighs on each. */
            engines: components["schemas"]["EngineAuthority"][];
            /** Format: date */
            last_detected_on: string;
        };
        SourceChannels: {
            source: {
                /** Format: uuid */
                id?: string;
                domain?: string;
            };
            channels: {
                name?: string | null;
                url?: string | null;
                /** @description How many of your questions the channel came back on. It is what orders the list. */
                questions?: number;
                videos?: number;
                citations?: number;
                surveys?: number;
                /** Format: date */
                first_seen_on?: string;
                /** Format: date */
                last_seen_on?: string;
                /** @description Read from the corroborations this account recorded on that channel or on one of its videos. */
                you_are_there?: boolean;
                video_list?: {
                    url?: string;
                    /** @description The text of your own questions that surfaced this video. */
                    questions?: string[];
                    citations?: number;
                    surveys?: number;
                    /** Format: date */
                    first_seen_on?: string;
                    /** Format: date */
                    last_seen_on?: string;
                }[];
            }[];
            /** @description The distinct videos cited on your questions, which is what the list is drawn from. */
            videos: number;
            /** @description Those whose channel is established. */
            named: number;
            /** @description Those the world does not name. */
            unnamed: number;
            /** @description Those still to be established. */
            pending: number;
            citations: number;
        };
        Account: {
            /** @description The legal name of the account, the one printed on its invoices. */
            name: string | null;
            /**
             * @description An ISO 3166-1 alpha-2 code. It decides the tax treatment of the next invoices, so it is
             *     the country of the entity being billed.
             */
            billing_country: string | null;
            /** @description The postal address, one string per line. */
            billing_address: string[];
            intra_eu_vat_number: string | null;
            /**
             * @description The language we write to this account in, for emails and for the hosted payment page of a top-up.
             * @enum {string}
             */
            language: "en" | "fr" | "es" | "de" | "it" | "pt";
            /** @description The time zone the hours of the account are shown in, as an IANA identifier. */
            timezone: string;
            /**
             * @description Who the language and the time zone belong to: the person a one-click connection acts for,
             *     or the oldest active owner of the account.
             */
            member: {
                email?: string;
                name?: string | null;
                /** @enum {string} */
                role?: "owner" | "manager" | "operator";
            } | null;
            /** Format: date-time */
            created_at: string;
        };
        Credits: {
            /** @description The wallet currency of the account. */
            currency: string;
            /** @description The gross balance. */
            balance_minor: number;
            /** @description What the account can spend now, net of reservations. */
            available_minor: number;
            held_minor: number;
            /**
             * @description Credits reserved by surveys in progress. A reservation is captured when its survey
             *     completes, or released.
             */
            holds: {
                amount_minor?: number;
                reason?: string | null;
                /** Format: date-time */
                created_at?: string;
            }[];
            /** @description Always null: Epovest credits never expire. Kept so an integration that reads it goes on reading it. */
            expires_at: null;
            /** @description The floor a top-up has to clear. */
            min_topup_minor: number;
            /**
             * @description What the account has set up to consume in a month: its trackers in draft, running or out
             *     of credit, plus the corroborations it monitors. `0` when nothing is set up yet.
             */
            monthly_estimate_minor: number;
            /**
             * @description Three amounts derived from that pace, worth one, three and six months of it, rounded and
             *     never under the floor. Take one of these when the person leaves the amount to you.
             */
            suggested_topups: {
                amount_minor?: number;
                /** @description The same amount in major units. */
                amount?: string;
                /** @description The runway it buys. */
                covers_months?: number;
            }[];
        };
        SpendLine: {
            category?: components["schemas"]["SpendCategory"];
            amount_minor?: number;
            count?: number;
        };
        ProjectSpend: {
            /**
             * Format: uuid
             * @description Null for the trackers filed under no project.
             */
            project_id?: string | null;
            name?: string | null;
            archived?: boolean;
            spent_minor?: number;
            lines?: components["schemas"]["SpendLine"][];
        };
        TrackerSpend: {
            /**
             * Format: uuid
             * @description The current version of the chain, so it goes straight into `GET /trackers/{id}/scores`.
             */
            tracker_id?: string | null;
            name?: string | null;
            /** Format: uuid */
            project_id?: string | null;
            /** @description False for a tracker that is no longer in the account list; its spend still counts in the total. */
            listed?: boolean;
            spent_minor?: number;
            survey_count?: number;
        };
        Usage: {
            currency: string;
            /** @description The month asked for, as `YYYY-MM`. */
            month: string | null;
            /** @description The first and last check debit counted, so quote it alongside the amount. */
            period: {
                /** Format: date */
                from?: string | null;
                /** Format: date */
                to?: string | null;
            };
            /**
             * @description The month in progress: `total_minor` is `spent_minor` (already debited) plus
             *     `remaining_minor` (what the active trackers and monitored corroborations will still run
             *     before month end, counted as real occurrences and recomputed from their configuration).
             *     A forecast: report it as one.
             */
            this_month_forecast: {
                month?: string;
                total_minor?: number;
                spent_minor?: number;
                remaining_minor?: number;
                lines?: components["schemas"]["SpendLine"][];
                active_trackers?: number;
                monitored_corroborations?: number;
            };
            /** @description The check spend of the period, matching the sum of both breakdowns. */
            total_spent_minor: number;
            by_category: components["schemas"]["SpendLine"][];
            by_project: components["schemas"]["ProjectSpend"][];
            /** @description The spend of each tracker over the period, biggest spender first. */
            by_tracker: components["schemas"]["TrackerSpend"][];
            /** @description Per month, newest first, up to twelve. */
            by_month: {
                month?: string;
                spent_minor?: number;
                by_category?: components["schemas"]["SpendLine"][];
                by_project?: components["schemas"]["ProjectSpend"][];
                by_tracker?: components["schemas"]["TrackerSpend"][];
            }[];
            /** @description How many months have spend, so you can tell whether twelve covered everything. */
            months_total: number;
            /** @description The ledger itself, newest first. */
            entries: {
                kind?: string;
                category?: components["schemas"]["SpendCategory"] | null;
                /** @description Signed. */
                amount_minor?: number;
                balance_after_minor?: number | null;
                reason?: string | null;
                tracker_name?: string | null;
                /** Format: date */
                period_start?: string | null;
                /**
                 * @description Where a check debit came from: true when the check was asked for on the tracker,
                 *     false when the cadence ran it, null on an entry that is not a check debit. The two
                 *     are worth separating in a spend report: one is a decision, the other the schedule.
                 */
                on_demand?: boolean | null;
                invoice_id?: string | null;
                /**
                 * Format: date-time
                 * @description The instant the entry was posted, in RFC 3339 with the UTC offset, to the second and
                 *     carrying the fraction the ledger recorded: it is the time that tells entries apart
                 *     and orders them.
                 */
                created_at?: string;
            }[];
            pagination: components["schemas"]["Pagination"];
        };
        /**
         * @description A thread of the account with the support team. Threads are shared with the members of the
         *     account, who see them in the app.
         */
        SupportThread: {
            id?: string;
            subject?: string | null;
            status?: string | null;
            /** @description The messages of the thread, in chronological order, answers of the support team included. */
            messages?: {
                [key: string]: unknown;
            }[];
        } & {
            [key: string]: unknown;
        };
    };
    responses: {
        /** @description `bad_request`: malformed body or parameter; the message says what. */
        BadRequest: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Error"];
            };
        };
        /** @description `unauthenticated`: missing, unknown or revoked key. */
        Unauthenticated: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Error"];
            };
        };
        /**
         * @description `insufficient_scope`: the credential may not do this, either because the key lacks the scope,
         *     or, on a one-click connection, because the person lacks the role the action needs (manager,
         *     or owner to start, pause and top up). On that path, read it as "this person may not do this"
         *     and tell them which role the action needs.
         */
        InsufficientScope: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Error"];
            };
        };
        /** @description `not_found`: unknown for this account. */
        NotFound: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Error"];
            };
        };
        /**
         * @description `rate_limited`: 120 requests per minute per credential, sliding window. Retry after
         *     `Retry-After` seconds.
         */
        RateLimited: {
            headers: {
                /** @description Seconds to wait before retrying. */
                "Retry-After"?: number;
                /** @description The budget of the window. */
                "X-RateLimit-Limit"?: number;
                /** @description What is left of it. */
                "X-RateLimit-Remaining"?: number;
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Error"];
            };
        };
        /** @description `validation_failed`: invalid tracker configuration; `violations[]` lists field and message. */
        ValidationFailed: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Error"] & {
                    violations?: {
                        field?: string | null;
                        message?: string;
                    }[];
                };
            };
        };
        /**
         * @description `insufficient_credits`: the balance does not cover it. The answer carries
         *     `cost_per_survey_minor` and `available_minor`, so you can name the shortfall to the person,
         *     and `top_up_url`, the page where they add credit: hand it to them.
         */
        InsufficientCredits: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Error"] & {
                    cost_per_survey_minor?: number;
                    available_minor?: number;
                    /** Format: uri */
                    top_up_url?: string;
                };
            };
        };
        /** @description `service_unavailable`: a backend is unreachable; retry later. */
        ServiceUnavailable: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Error"];
            };
        };
    };
    parameters: {
        /** @description The id of the tracker. */
        TrackerId: string;
        /** @description The id of the project. */
        ProjectId: string;
        /** @description The id of the surface. */
        SurfaceId: string;
        /** @description The id of the corroboration. */
        CorroborationId: string;
        /** @description The id of the logbook entry. Suite moves carry no id. */
        LogbookEntryId: string;
        /** @description The id of the quest. */
        QuestId: string;
        /** @description The id of the competitor scan. */
        CompetitorScanId: string;
        /** @description The id of the source on the Atlas. */
        SourceId: string;
        /**
         * @description The key of a check of your own. It derives from the label at birth and then freezes, being
         *     the coordinate of the cells already recorded.
         */
        CheckKey: string;
        /**
         * @description Clamped, not rejected: ask for page 99 of 3 and you get page 3 back, with `pagination.page`
         *     saying 3. Stop on `pagination.page >= pagination.pages`.
         */
        Page: number;
        PerPage: number;
    };
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    listTrackers: {
        parameters: {
            query?: {
                /** @description A project UUID, or `default` for the trackers filed under no project. */
                project?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The trackers of the account. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        trackers: components["schemas"]["Tracker"][];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            /** @description The `project` filter names no project of the account. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    createTracker: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TrackerCreate"];
            };
        };
        responses: {
            /** @description The tracker, in draft. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        tracker: components["schemas"]["Tracker"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            422: components["responses"]["ValidationFailed"];
            429: components["responses"]["RateLimited"];
        };
    };
    getTracker: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The tracker. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        tracker: components["schemas"]["Tracker"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    updateTracker: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TrackerUpdate"];
            };
        };
        responses: {
            /** @description The tracker as it now stands, and whether a version was created. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        tracker: components["schemas"]["Tracker"];
                        /** @description True when the edit recorded a new tracker version, which carries a new id. */
                        version_created: boolean;
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `not_editable`: a retired version is revision history and takes nothing. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            422: components["responses"]["ValidationFailed"];
            429: components["responses"]["RateLimited"];
        };
    };
    startTracker: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The tracker, measuring. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        tracker: components["schemas"]["Tracker"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            402: components["responses"]["InsufficientCredits"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /**
             * @description `tracker_archived`: bring it back first with `POST /trackers/{id}/archive` and
             *     `{"archived": false}`. `not_startable`: a retired version never restarts, work on the
             *     current version instead. `account_closing`: the account is scheduled for deletion, its
             *     owner restores it in the app first.
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
            503: components["responses"]["ServiceUnavailable"];
        };
    };
    surveyNow: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description A survey of this tracker was already running: it is the one that comes back. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        survey: components["schemas"]["Survey"];
                    };
                };
            };
            /** @description The survey that was just started. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        survey: components["schemas"]["Survey"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            402: components["responses"]["InsufficientCredits"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /**
             * @description The refusal names the move that unblocks: `tracker_not_active` (start it first),
             *     `tracker_archived` (bring it back first), `already_starting` (another call is starting
             *     one right now, nothing spent), `account_closing` (the account is scheduled for deletion).
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
            503: components["responses"]["ServiceUnavailable"];
        };
    };
    pauseTracker: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The tracker, paused. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        tracker: components["schemas"]["Tracker"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `not_active`: only an active tracker can be paused. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    archiveTracker: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["ArchiveState"];
            };
        };
        responses: {
            /** @description The tracker, filed away or back to the list. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        tracker: components["schemas"]["Tracker"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_tracker`: `archived` must be a boolean. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    listSurveys: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The surveys of the chain. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        surveys: components["schemas"]["Survey"][];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    getResults: {
        parameters: {
            query?: {
                /**
                 * @description One of the analysts that carry a score. The `custom_prompt` analyst yields a text note
                 *     per response, so it is read through `GET /trackers/{id}/responses`.
                 */
                analyst?: "keyword_presence" | "share_of_voice" | "sentiment";
                engine?: components["schemas"]["Engine"];
            };
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The score series. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        scores: components["schemas"]["Score"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    getResponses: {
        parameters: {
            query: {
                engine: components["schemas"]["Engine"];
                /** @description Keeps the answers whose text carries this wording. */
                q?: string;
                /** @description Keeps the answers to this question. */
                question?: string;
                /** @description A survey id of this chain. */
                survey?: string;
                /**
                 * @description The answers where the sentiment analyst judged a keyword mention with that tone, so a
                 *     week's negative answers come back in one call.
                 */
                tone?: components["schemas"]["MentionSentiment"];
                /** @description `raw` adds the full engine payload as `raw_response`. */
                include?: "raw";
                /**
                 * @description Clamped, not rejected: ask for page 99 of 3 and you get page 3 back, with `pagination.page`
                 *     saying 3. Stop on `pagination.page >= pagination.pages`.
                 */
                page?: components["parameters"]["Page"];
                per_page?: components["parameters"]["PerPage"];
            };
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of answers. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        responses: components["schemas"]["EngineResponse"][];
                        pagination: components["schemas"]["Pagination"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    listKeywordDiscoveries: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The suggestions and the domains set aside. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        discoveries: components["schemas"]["KeywordDiscovery"][];
                        dismissed: string[];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    acceptKeywordDiscovery: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DomainOrDomains"];
            };
        };
        responses: {
            /** @description The keywords now tracked, and the tracker as it stands. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Present when `domain` was sent. */
                        keyword?: string;
                        /** @description Present when `domains` was sent. */
                        keywords?: string[];
                        tracker: components["schemas"]["Tracker"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            /**
             * @description A domain is not among the current suggestions of the tracker; `domains` lists the
             *     offenders.
             */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /**
             * @description `keyword_cap_reached`, which carries the cap as `keyword_cap`, or `not_editable` on a
             *     retired version.
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    dismissKeywordDiscovery: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DomainOrDomains"];
            };
        };
        responses: {
            /** @description The domains now set aside, in the shape that was sent. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        dismissed: string | string[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            /** @description A domain is not among the current suggestions; `domains` lists the offenders. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description `not_editable`: a retired tracker version is revision history. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    restoreKeywordDiscovery: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the tracker. */
                id: components["parameters"]["TrackerId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DomainOrDomains"];
            };
        };
        responses: {
            /** @description The domains now eligible again, in the shape that was sent. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        restored: string | string[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `not_editable`: a retired tracker version is revision history. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    listProjects: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The projects of the account. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        projects: components["schemas"]["Project"][];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            429: components["responses"]["RateLimited"];
        };
    };
    createProject: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @description The name of the folder, unique per account. */
                    name: string;
                } & components["schemas"]["CanonFields"];
            };
        };
        responses: {
            /** @description The project. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProjectEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            /** @description `project_exists`: the answer carries the existing project as `project`. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"] & {
                        project?: components["schemas"]["Project"];
                    };
                };
            };
            /** @description `invalid_name` or `invalid_canon`: the message names what it refuses. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    renameProject: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    name: string;
                };
            };
        };
        responses: {
            /** @description The project, renamed. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProjectEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /**
             * @description `project_exists`: another project of the account already goes by this name, and the
             *     answer carries it as `project`.
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"] & {
                        project?: components["schemas"]["Project"];
                    };
                };
            };
            /** @description `invalid_name`: a non-empty name, of at most the length the message names. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    getCanon: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The canon of the project and the history of its revisions. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        project_id: string;
                        project: string;
                        canon: components["schemas"]["Canon"];
                        /** @description The number of the current version, null when the canon was never posted. */
                        canon_version: number | null;
                        history: components["schemas"]["CanonVersion"][];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    updateProjectCanon: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CanonFields"];
            };
        };
        responses: {
            /** @description The project as it now stands, and whether a version was recorded. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        project: components["schemas"]["Project"];
                        version_created: boolean;
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_canon`: a field is empty where it must not be, or past its cap. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    archiveProject: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["ArchiveState"];
            };
        };
        responses: {
            /** @description The project, filed away or back in use. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProjectEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_project`: `archived` must be a boolean. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    getLinkTargets: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The link targets of the project. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LinkTargets"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    setLinkTargets: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @description The full list of the free addresses, as absolute http(s) URLs. */
                    link_targets: string[];
                };
            };
        };
        responses: {
            /** @description The link targets the project now holds. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LinkTargets"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_link_targets`: the message says what the list takes. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    listSurfaces: {
        parameters: {
            query?: {
                /**
                 * @description `registry`, the default, orders by shown name, the order where a known line is found
                 *     again; `authority` orders by the measured authority of the domain, the most read first.
                 *     It orders and never filters: every surface stays in the answer.
                 */
                sort?: "registry" | "authority";
                /**
                 * @description `only` lists what is out of the registry, most recently taken out first. Omitted, the
                 *     read carries the registry alone.
                 */
                deleted?: "only";
            };
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The surfaces of the project. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        surfaces: components["schemas"]["Surface"][];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_sort` or `invalid_filter`: the message names the accepted values. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    createSurface: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /**
                     * Format: uri
                     * @description The exact page, absolute http(s).
                     */
                    url: string;
                    type?: components["schemas"]["SurfaceType"];
                    label?: string | null;
                    /** @description Short language codes, like `["en", "pt-br"]`. They are the columns of the checklist. */
                    languages?: string[];
                    notes?: string | null;
                };
            };
        };
        responses: {
            /** @description The surface, registered. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SurfaceEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_type` (the message lists the catalogue) or `invalid_surface`. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    deleteSurface: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The surface, out of the registry. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SurfaceEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    updateSurface: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uri */
                    url?: string | null;
                    type?: components["schemas"]["SurfaceType"];
                    label?: string | null;
                    languages?: string[];
                    notes?: string | null;
                };
            };
        };
        responses: {
            /** @description The surface, and the checklist columns that left the model. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        surface: components["schemas"]["Surface"];
                        dropped_checklist_columns: components["schemas"]["DroppedChecklistColumn"][];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_surface` or `invalid_type`, and nothing changes. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    restoreSurface: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The surface, back in the registry. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SurfaceEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    tickSurfaceChecklist: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    ticks: components["schemas"]["ChecklistTick"][];
                };
            };
        };
        responses: {
            /** @description The surface, with the checklist as it now reads. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SurfaceEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /**
             * @description `no_canon` (a canon cell has nothing to restate: set the canon, then tick again),
             *     `not_a_surface` (setting aside the last canon cell), or `surface_deleted` (bring the
             *     surface back first).
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /**
             * @description `invalid_checklist`: unknown item, unknown language, a language on a site-wide item, or a
             *     set-aside without reason. The message says what to send, and not a single tick is written.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    addSurfaceCheck: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @description The wording of the check. The key derives from it at birth and then freezes. */
                    label: string;
                    /** @description `language`, the default, is one cell per language of the surface; `site` one cell for the whole site. */
                    scope?: components["schemas"]["ChecklistScope"];
                    /** @default false */
                    restates_canon?: boolean;
                };
            };
        };
        responses: {
            /** @description The check already existed under this label: the surface and its key come back. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SurfaceCheckEnvelope"];
                };
            };
            /** @description The surface, and the key of the check that was added. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SurfaceCheckEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `check_cap_reached`, `duplicate_check` or `surface_deleted`. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description `invalid_check`: the message names the field it refuses. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    deleteSurfaceCheck: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
                /**
                 * @description The key of a check of your own. It derives from the label at birth and then freezes, being
                 *     the coordinate of the cells already recorded.
                 */
                key: components["parameters"]["CheckKey"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The surface, with the check out of the checklist. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SurfaceEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            /** @description `unknown_check`, or an unknown surface. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description `surface_deleted`: bring the surface back first. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    updateSurfaceCheck: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
                /**
                 * @description The key of a check of your own. It derives from the label at birth and then freezes, being
                 *     the coordinate of the cells already recorded.
                 */
                key: components["parameters"]["CheckKey"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    label?: string | null;
                    /** @description Omitted or null, it is kept as is. */
                    restates_canon?: boolean | null;
                };
            };
        };
        responses: {
            /** @description The surface, with the check as it now reads. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SurfaceEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `duplicate_check` or `surface_deleted`. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description `invalid_check`: the message names the field it refuses. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    restoreSurfaceCheck: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
                /**
                 * @description The key of a check of your own. It derives from the label at birth and then freezes, being
                 *     the coordinate of the cells already recorded.
                 */
                key: components["parameters"]["CheckKey"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The surface, with the check back in the checklist. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SurfaceEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            /** @description `unknown_check`, or an unknown surface. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description `surface_deleted`: bring the surface back first. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    convertSurfaceToCorroboration: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the surface. */
                id: components["parameters"]["SurfaceId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The corroboration already existed and was put back live. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CorroborationEnvelope"];
                };
            };
            /** @description The corroboration, recorded. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CorroborationEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /**
             * @description `own_domain`: the own site of the brand stays a surface. The other refusals of the
             *     registry answer with their own slug.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    listCorroborations: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The corroborations of the project. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        corroborations: components["schemas"]["Corroboration"][];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    createCorroboration: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /**
                     * Format: uri
                     * @description The exact page, absolute http(s).
                     */
                    url: string;
                    label?: string | null;
                    notes?: string | null;
                    /**
                     * Format: date
                     * @description The day the page was PUBLISHED, as `YYYY-MM-DD`, null when unknown rather than guessed.
                     */
                    published_on?: string | null;
                    request_channel?: components["schemas"]["RequestChannel"];
                };
            };
        };
        responses: {
            /** @description The corroboration, recorded. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CorroborationEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `duplicate`: this page is already in the registry of this project. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /**
             * @description `unplaceable_url` (the address has no registrable domain), `own_domain` (this is the own
             *     site of the brand: use `POST /projects/{id}/surfaces`), or `invalid_corroboration`.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    setRegistryMonitoring: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    monitoring?: components["schemas"]["MonitoringCadence"];
                };
            };
        };
        responses: {
            /** @description The cadence now set, and how many lines it covered. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        monitoring: components["schemas"]["MonitoringCadence"];
                        /** @description How many lines of the registry the move covered. */
                        corroborations: number;
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_monitoring`: the message lists the catalogue. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    updateCorroboration: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the corroboration. */
                id: components["parameters"]["CorroborationId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uri */
                    url?: string | null;
                    label?: string | null;
                    notes?: string | null;
                    /** Format: date */
                    published_on?: string | null;
                    request_channel?: components["schemas"]["RequestChannel"];
                    monitoring?: components["schemas"]["MonitoringCadence"];
                };
            };
        };
        responses: {
            /** @description The corroboration as it now stands. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CorroborationEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /**
             * @description `corroboration_archived` or `page_not_readable`: watching applies to a live line whose
             *     page reads, and `off` is always accepted.
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description `invalid_corroboration`, `unplaceable_url` or `own_domain`. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    verifyCorroboration: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the corroboration. */
                id: components["parameters"]["CorroborationId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The corroboration, with the findings of the pass. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CorroborationEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /**
             * @description `corroboration_archived`: put the line back live with `POST /corroborations/{id}/archive`
             *     and `{"archived": false}` to check it again.
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    archiveCorroboration: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the corroboration. */
                id: components["parameters"]["CorroborationId"];
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["ArchiveState"];
            };
        };
        responses: {
            /** @description The corroboration, taken down or back live. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CorroborationEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_corroboration`: `archived` must be a boolean. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    convertCorroborationToSurface: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the corroboration. */
                id: components["parameters"]["CorroborationId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The surface already existed and was brought back. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SurfaceEnvelope"];
                };
            };
            /** @description The surface, registered. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SurfaceEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    listCorroborationCandidates: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The candidates, and how many surveys were read. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        candidates: components["schemas"]["CorroborationCandidate"][];
                        /** @description The addresses refused so far, in lowercase and without a trailing slash. */
                        dismissed: string[];
                        surveys_scanned: number;
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    dismissCorroborationCandidate: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /**
                     * Format: uri
                     * @description The address of the candidate, exactly as listed.
                     */
                    url: string;
                    /**
                     * @description The STATE you want. Omitted, the page is refused; `false` lets it be proposed again.
                     * @default true
                     */
                    dismissed?: boolean;
                };
            };
        };
        responses: {
            /** @description The address, under `dismissed` once refused, under `restored` once proposable again. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        dismissed?: string;
                        restored?: string;
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_corroboration`: `url` is required, and `dismissed` is a boolean. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    getLogbook: {
        parameters: {
            query?: {
                /** @description `tool` for suite moves, `manual` for logbook entries. */
                source?: "tool" | "manual";
                /** @description Matches manual entries, which are the ones that carry a category. */
                category?: components["schemas"]["LogbookCategory"];
                /** @description The dated trail of one quest. Matches manual entries, which are the ones that carry a quest. */
                quest_id?: string;
                /**
                 * @description `only` lists the trash, most recently taken out first. It carries recorded entries only,
                 *     so it goes without `source`, `category` and `quest_id`.
                 */
                deleted?: "only";
            };
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The logbook of the project. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        logbook: components["schemas"]["LogbookItem"][];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /**
             * @description `invalid_filter`, `invalid_category`, `invalid_source` or `invalid_quest`: the message
             *     names the accepted values.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    createLogbookEntry: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the project. */
                id: components["parameters"]["ProjectId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    category: components["schemas"]["LogbookCategory"];
                    /** @description A short wording: it is what the annotation shows. */
                    label: string;
                    /** @description ISO 8601 date or datetime, read as UTC without an offset. Omitted, now. */
                    occurred_at?: string;
                    notes?: string | null;
                    /**
                     * Format: uuid
                     * @description The quest of the same project the action moves forward.
                     */
                    quest_id?: string | null;
                };
            };
        };
        responses: {
            /** @description The same entry was already recorded, or was brought back from the trash. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LogbookEntryEnvelope"];
                };
            };
            /** @description The entry, recorded. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LogbookEntryEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_category`, `invalid_date`, `invalid_entry` or `invalid_quest`. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    deleteLogbookEntry: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the logbook entry. Suite moves carry no id. */
                id: components["parameters"]["LogbookEntryId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The entry is out of the logbook. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @constant */
                        deleted: true;
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    updateLogbookEntry: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the logbook entry. Suite moves carry no id. */
                id: components["parameters"]["LogbookEntryId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    category?: components["schemas"]["LogbookCategory"];
                    label?: string | null;
                    occurred_at?: string;
                    notes?: string | null;
                    /** Format: uuid */
                    quest_id?: string | null;
                };
            };
        };
        responses: {
            /** @description The entry as it now stands. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LogbookEntryEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_entry`, `invalid_category`, `invalid_date` or `invalid_quest`. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    restoreLogbookEntry: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the logbook entry. Suite moves carry no id. */
                id: components["parameters"]["LogbookEntryId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The entry, back in the logbook. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LogbookEntryEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    listQuests: {
        parameters: {
            query?: {
                /** @description `open` by default; `done` and `dismissed` read the closed history. */
                status?: components["schemas"]["QuestStatus"];
                /** @description Scopes the file to one project. */
                project_id?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * @description The quest file. `pending` comes with the open file; on the project-scoped read it also
             *     carries `corroboration_candidates`.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        quests: components["schemas"]["Quest"][];
                        pending?: components["schemas"]["QuestPending"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_status` or `invalid_project`: the message lists the catalogue. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    createQuest: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    project_id: string;
                    /** @description A short wording of the move: it is what the file shows. */
                    title: string;
                    notes?: string | null;
                };
            };
        };
        responses: {
            /** @description A quest with this title is already open in this project: it is the one that comes back. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["QuestEnvelope"];
                };
            };
            /** @description The quest, added. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["QuestEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_quest` or `invalid_project`. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    updateQuest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the quest. */
                id: components["parameters"]["QuestId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    title?: string | null;
                    notes?: string | null;
                };
            };
        };
        responses: {
            /** @description The quest as it now stands. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["QuestEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_quest`: a field was sent as something other than text. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    completeQuest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the quest. */
                id: components["parameters"]["QuestId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The quest, done. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["QuestEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    dismissQuest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the quest. */
                id: components["parameters"]["QuestId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The quest, set aside. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["QuestEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    reopenQuest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the quest. */
                id: components["parameters"]["QuestId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The quest, back in the file. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["QuestEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    listCompetitorScans: {
        parameters: {
            query?: {
                project_id?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The competitor scans. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        competitor_scans: components["schemas"]["CompetitorScan"][];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_project`: `project_id` must be the UUID of a project of the account. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    createCompetitorScan: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    project_id: string;
                    /** @description Omitted, it takes the category, or the name of the project. */
                    title?: string;
                    /** @description The engine the questions are asked to. Omitted, `chatgpt`. */
                    engine?: components["schemas"]["Engine"];
                    /** @description The language the questions are asked in, one of those they are written in. Omitted, the canonical language of the project when it is one of them, or `en`. */
                    language?: string;
                    country?: string | null;
                    /** @description What qualifies each company in the questions. */
                    category?: string;
                    /** @description What buyers use it for. Omitted, the category. */
                    usage?: string;
                    subjects: {
                        name: string;
                        website: string;
                    }[];
                    /** @description Which of the four questions each company gets. Omitted, all four. */
                    templates?: components["schemas"]["CompetitorTemplate"][];
                };
            };
        };
        responses: {
            /** @description The scan, in draft, with the questions it derived. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CompetitorScanEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_project`, `invalid_engine`, `invalid_template`, `invalid_language` or `invalid_competitor_scan`. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    getCompetitorScan: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the competitor scan. */
                id: components["parameters"]["CompetitorScanId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The scan, and its report once it has results. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        competitor_scan: components["schemas"]["CompetitorScan"];
                        report: components["schemas"]["CompetitorScanReport"] | null;
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    updateCompetitorScan: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the competitor scan. */
                id: components["parameters"]["CompetitorScanId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    questions?: {
                        /** Format: uuid */
                        id: string;
                        text?: string;
                    }[];
                    rescan_cadence?: ("weekly" | "monthly") | null;
                };
            };
        };
        responses: {
            /** @description The scan as it now stands. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CompetitorScanEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /**
             * @description `already_launched` (a measured scan keeps its questions: prepare another one to ask
             *     something else), `scan_not_armed` (arm the scan first, the cadence follows the first
             *     check) or `account_closing` (the account is scheduled for deletion).
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description `invalid_questions`, `unknown_question`, `duplicate_question`, `question_too_long`, `no_question` or `invalid_cadence`. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    startCompetitorScan: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the competitor scan. */
                id: components["parameters"]["CompetitorScanId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The scan, armed. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CompetitorScanEnvelope"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            402: components["responses"]["InsufficientCredits"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `no_question`, `no_engine_available`, `already_starting` or `account_closing`. Nothing was charged. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    listSources: {
        parameters: {
            query?: {
                /** @description Keeps the domains containing that text. */
                domain?: string;
                /** @description Keeps the sources that engine has cited at least once. */
                engine?: components["schemas"]["Engine"];
                /**
                 * @description `aa_chatgpt`, `aa_claude`, `aa_gemini`, `aa_perplexity`, `aa_mistral` and `aa_grok` each
                 *     give the ranking of one AI and keep only the sources that AI cites. The others order
                 *     across all AIs (`detections`, the default), by number of distinct engines (`engines`), by
                 *     most recent detection (`freshness`) or alphabetically (`domain`).
                 */
                sort?: "detections" | "engines" | "freshness" | "domain" | "aa_chatgpt" | "aa_claude" | "aa_gemini" | "aa_perplexity" | "aa_mistral" | "aa_grok";
                /**
                 * @description Left out, each sort takes its natural way, strongest first for a ranking and A to Z for
                 *     `domain`. Ascending is what answers "where am I weakest".
                 */
                dir?: "asc" | "desc";
                /**
                 * @description The map of one brand: the UUID of a project of the account, or `default` for the trackers
                 *     filed under none. Left out, the map covers every tracker of the account.
                 */
                project_id?: string;
                /**
                 * @description Clamped, not rejected: ask for page 99 of 3 and you get page 3 back, with `pagination.page`
                 *     saying 3. Stop on `pagination.page >= pagination.pages`.
                 */
                page?: components["parameters"]["Page"];
                per_page?: components["parameters"]["PerPage"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of the Atlas. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        sources: components["schemas"]["Source"][];
                        pagination: components["schemas"]["Pagination"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_engine`, `invalid_sort`, `invalid_direction` or `invalid_project`. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    getSource: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the source on the Atlas. */
                id: components["parameters"]["SourceId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The source. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        source: components["schemas"]["Source"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
        };
    };
    listSourceChannels: {
        parameters: {
            query?: {
                /** @description The UUID of a project of the account, or `default` for the trackers filed under none. */
                project_id?: string;
            };
            header?: never;
            path: {
                /** @description The id of the source on the Atlas. */
                id: components["parameters"]["SourceId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The channels, and the counts the list is drawn from. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SourceChannels"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            /** @description `invalid_project`: the message says what `project_id` takes. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
        };
    };
    getAccountSettings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The settings of the account. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        account: components["schemas"]["Account"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            429: components["responses"]["RateLimited"];
        };
    };
    updateAccountSettings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @description The legal name printed on the invoices, at most 160 characters. */
                    name?: string | null;
                    /** @description An ISO 3166-1 alpha-2 code, like `FR` or `US`. */
                    billing_country?: string | null;
                    /** @description One string per line, three lines of 150 characters at most. */
                    billing_address?: string[] | null;
                    /** @description The two-letter code of an EU member state followed by its national number, like `FR12345678901`. */
                    intra_eu_vat_number?: string | null;
                    /** @enum {string|null} */
                    language?: "en" | "fr" | "es" | "de" | "it" | "pt" | null;
                    /** @description An IANA identifier, like `Europe/Paris`, `America/New_York` or `UTC`. */
                    timezone?: string | null;
                };
            };
        };
        responses: {
            /** @description The settings as they now stand. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        account: components["schemas"]["Account"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            /**
             * @description `no_member`: the account has no active owner whose language and time zone could be set;
             *     its members are fixed in the app.
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description `invalid_account`: the message names the field it refuses. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            429: components["responses"]["RateLimited"];
            503: components["responses"]["ServiceUnavailable"];
        };
    };
    getCredits: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The balance, the reservations, and the amounts derived from the pace. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Credits"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["ServiceUnavailable"];
        };
    };
    topupCredits: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /**
                     * @description Major units of the wallet currency: `50` means 50.00, `12.5` means 12.50. Use it
                     *     when the person names the amount, and pass exactly the number they said.
                     */
                    amount?: number | string | null;
                    /**
                     * @description Minor units: `5000` means 50.00. Use it when the person leaves the amount to you:
                     *     take one of the `suggested_topups[]` of `GET /credits` and pass its `amount_minor`.
                     */
                    amount_minor?: number | null;
                };
            };
        };
        responses: {
            /** @description The hosted payment page, and the amount in both units. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uri */
                        payment_url: string;
                        /** @description The amount in major units. */
                        amount: string;
                        amount_minor: number;
                        /** @description The wallet currency, upper case. */
                        currency: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            /**
             * @description `billing_country_missing` (declare `billing_country` with `PATCH /account` first: it
             *     decides the tax on the invoice), `email_unverified` (the account owner verifies their
             *     email in the app first) or `no_billing_contact` (the account has no owner to bill).
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /**
             * @description `below_min_topup`: the amount is under the floor, given back as `min_topup` and
             *     `min_topup_minor`. `above_max_topup`: it is over the most one payment takes, given back
             *     as `max_topup` and `max_topup_minor`.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"] & {
                        min_topup?: string;
                        min_topup_minor?: number;
                    };
                };
            };
            429: components["responses"]["RateLimited"];
            503: components["responses"]["ServiceUnavailable"];
        };
    };
    getUsage: {
        parameters: {
            query?: {
                /** @description `YYYY-MM` narrows everything to one month. */
                month?: string;
                /** @description Narrows `entries[]` alone, since both breakdowns are spend by nature. */
                type?: "in" | "out";
                /**
                 * @description Clamped, not rejected: ask for page 99 of 3 and you get page 3 back, with `pagination.page`
                 *     saying 3. Stop on `pagination.page >= pagination.pages`.
                 */
                page?: components["parameters"]["Page"];
                per_page?: components["parameters"]["PerPage"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The spend of the period. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Usage"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["ServiceUnavailable"];
        };
    };
    contactSupport: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @description What you want to tell us. Include what you tried and what happened. */
                    message: string;
                    /** @description Title of the thread. Derived from the message when omitted; ignored when replying. */
                    subject?: string;
                    /** @description Sorts the message on arrival. */
                    kind?: components["schemas"]["SupportMessageKind"];
                    /**
                     * Format: uuid
                     * @description Reply to this thread instead of opening a new one.
                     */
                    thread_id?: string;
                };
            };
        };
        responses: {
            /** @description The message was sent, and the thread it landed in. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @constant */
                        sent: true;
                        thread_id: string | null;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["ServiceUnavailable"];
        };
    };
    listSupportThreads: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The support threads. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        threads: components["schemas"]["SupportThread"][];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["ServiceUnavailable"];
        };
    };
    getSupportThread: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The id of the support thread. */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The thread and its messages. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        thread: components["schemas"]["SupportThread"];
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["InsufficientScope"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["ServiceUnavailable"];
        };
    };
}
