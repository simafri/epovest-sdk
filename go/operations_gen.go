// FICHIER GENERE, ne pas editer : `go run .` dans scripts/generate le reecrit depuis
// docs/openapi.yaml, la description de l'API que ce SDK parle.

package epovest

import (
	"context"
	"net/url"
)

// ListCompetitorScansParams: the query parameters of ListCompetitorScans. What is left at nil is
// left out of the request.
type ListCompetitorScansParams struct {
	ProjectID *string
}

// GetLogbookParams: the query parameters of GetLogbook. What is left at nil is left out of the
// request.
type GetLogbookParams struct {
	// Source: `tool` for suite moves, `manual` for logbook entries.
	Source *string
	// Category: Matches manual entries, which are the ones that carry a category.
	Category *LogbookCategory
	// QuestID: The dated trail of one quest. Matches manual entries, which are the ones that carry a
	// quest.
	QuestID *string
	// Deleted: `only` lists the trash, most recently taken out first. It carries recorded entries
	// only, so it goes without `source`, `category` and `quest_id`.
	Deleted *string
}

// ListSurfacesParams: the query parameters of ListSurfaces. What is left at nil is left out of the
// request.
type ListSurfacesParams struct {
	// Sort: `registry`, the default, orders by shown name, the order where a known line is found
	// again; `authority` orders by the measured authority of the domain, the most read first. It
	// orders and never filters: every surface stays in the answer.
	Sort *string
	// Deleted: `only` lists what is out of the registry, most recently taken out first. Omitted, the
	// read carries the registry alone.
	Deleted *string
}

// ListQuestsParams: the query parameters of ListQuests. What is left at nil is left out of the
// request.
type ListQuestsParams struct {
	// Status: `open` by default; `done` and `dismissed` read the closed history.
	Status *QuestStatus
	// ProjectID: Scopes the file to one project.
	ProjectID *string
}

// ListSourcesParams: the query parameters of ListSources. What is left at nil is left out of the
// request.
type ListSourcesParams struct {
	// Domain: Keeps the domains containing that text.
	Domain *string
	// Engine: Keeps the sources that engine has cited at least once.
	Engine *Engine
	// Sort: `aa_chatgpt`, `aa_claude`, `aa_gemini`, `aa_perplexity`, `aa_mistral` and `aa_grok` each
	// give the ranking of one AI and keep only the sources that AI cites. The others order across all
	// AIs (`detections`, the default), by number of distinct engines (`engines`), by most recent
	// detection (`freshness`) or alphabetically (`domain`).
	Sort *string
	// Dir: Left out, each sort takes its natural way, strongest first for a ranking and A to Z for
	// `domain`. Ascending is what answers "where am I weakest".
	Dir *string
	// ProjectID: The map of one brand: the UUID of a project of the account, or `default` for the
	// trackers filed under none. Left out, the map covers every tracker of the account.
	ProjectID *string
	// Page: Clamped, not rejected: ask for page 99 of 3 and you get page 3 back, with
	// `pagination.page` saying 3. Stop on `pagination.page >= pagination.pages`.
	Page    *int
	PerPage *int
}

// ListSourceChannelsParams: the query parameters of ListSourceChannels. What is left at nil is
// left out of the request.
type ListSourceChannelsParams struct {
	// ProjectID: The UUID of a project of the account, or `default` for the trackers filed under none.
	ProjectID *string
}

// ListTrackersParams: the query parameters of ListTrackers. What is left at nil is left out of the
// request.
type ListTrackersParams struct {
	// Project: A project UUID, or `default` for the trackers filed under no project.
	Project *string
}

// GetResponsesParams: the query parameters of GetResponses. What is left at nil is left out of the
// request.
type GetResponsesParams struct {
	// Engine: Required.
	Engine Engine
	// Q: Keeps the answers whose text carries this wording.
	Q *string
	// Question: Keeps the answers to this question.
	Question *string
	// Survey: A survey id of this chain.
	Survey *string
	// Tone: The answers where the sentiment analyst judged a keyword mention with that tone, so a
	// week's negative answers come back in one call.
	Tone *MentionSentiment
	// Include: `raw` adds the full engine payload as `raw_response`.
	Include *string
	// Page: Clamped, not rejected: ask for page 99 of 3 and you get page 3 back, with
	// `pagination.page` saying 3. Stop on `pagination.page >= pagination.pages`.
	Page    *int
	PerPage *int
}

// GetResultsParams: the query parameters of GetResults. What is left at nil is left out of the
// request.
type GetResultsParams struct {
	// Analyst: One of the analysts that carry a score. The `custom_prompt` analyst yields a text note
	// per response, so it is read through `GET /trackers/{id}/responses`.
	Analyst *string
	Engine  *Engine
}

// GetUsageParams: the query parameters of GetUsage. What is left at nil is left out of the
// request.
type GetUsageParams struct {
	// Month: `YYYY-MM` narrows everything to one month.
	Month *string
	// Type: Narrows `entries[]` alone, since both breakdowns are spend by nature.
	Type *string
	// Page: Clamped, not rejected: ask for page 99 of 3 and you get page 3 back, with
	// `pagination.page` saying 3. Stop on `pagination.page >= pagination.pages`.
	Page    *int
	PerPage *int
}

// GetAccountSettings reads the settings of the account.
//
// The legal name, the billing country, the postal address and the intra-EU VAT number, plus the
// language we write to the account in and the time zone its hours are shown in. Read before you
// write: only the fields you send change, so this answer is what tells you the value of everything
// you are leaving alone. `language` and `timezone` always come back with the value in force, `en`
// and `UTC` by default.
//
// GET /account. Scope: read. MCP tool: get_account_settings.
func (c *Client) GetAccountSettings(ctx context.Context) (*GetAccountSettingsResponse, error) {
	path := "/account"
	var query url.Values

	out := &GetAccountSettingsResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// UpdateAccountSettings changes the settings of the account.
//
// Only the fields you send change. `billing_country`, `billing_address` and `intra_eu_vat_number`
// clear when you send `null`; `name`, `language` and `timezone` keep their value on `null`, so
// name the language or the time zone you want. A postal address and a VAT number travel with
// `billing_country`: send the country in the same call, and the VAT number goes with an EU
// country. What you write applies to the invoices issued from then on. Writing the billing
// identity is owner only. Signing in is set up in the app: the email address, the password and the
// second factor are confirmed there by the person themselves.
//
// PATCH /account. Scope: write. MCP tool: update_account_settings.
func (c *Client) UpdateAccountSettings(ctx context.Context, body any) (*UpdateAccountSettingsResponse, error) {
	path := "/account"
	var query url.Values

	out := &UpdateAccountSettingsResponse{}
	if err := c.Do(ctx, "PATCH", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListCompetitorScans lists the competitor scans of the account.
//
// The scans of the account, newest first, without their list of places.
//
// GET /competitor-scans. Scope: read. MCP tool: list_competitor_scans.
func (c *Client) ListCompetitorScans(ctx context.Context, params ListCompetitorScansParams) (*ListCompetitorScansResponse, error) {
	path := "/competitor-scans"
	query := Query(map[string]any{
		"project_id": params.ProjectID,
	})

	out := &ListCompetitorScansResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// CreateCompetitorScan prepares a competitor scan, as a draft.
//
// Prepares a scan on a basket of up to 5 companies of the same market, as a DRAFT: the answer
// carries the questions it derived for you to read, and the amount it would cost as
// `estimated_cost_minor`. Each subject needs a `website`, since a whole domain found in a page is
// what tells two companies with the same name apart. Three companies or more and the places rank
// by recurrence, by how many of the basket each one covers. Manager or above.
//
// POST /competitor-scans. Scope: write. MCP tool: create_competitor_scan.
func (c *Client) CreateCompetitorScan(ctx context.Context, body any) (*CreateCompetitorScanResponse, error) {
	path := "/competitor-scans"
	var query url.Values

	out := &CreateCompetitorScanResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// GetCompetitorScan reads one scan and its accumulated list of places.
//
// Every place holds `subjects`, the number of the basket corroborated there, its `reach` (the way
// in), the `ai_authority` of the domain, its exact `pages`, and `client_present`, which says
// whether the account already recorded a corroboration there. The list ACCUMULATES over every
// check, deduplicated by URL, so `seen_in_checks` counts checks and never citations. `controlled`
// is what each company publishes on its own site, and `rivals` the competitive set the engine
// names. To act on a place, add a quest with its URL.
//
// GET /competitor-scans/{id}. Scope: read. MCP tool: get_competitor_scan.
func (c *Client) GetCompetitorScan(ctx context.Context, id string) (*GetCompetitorScanResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/competitor-scans/" + idSegment
	var query url.Values

	out := &GetCompetitorScanResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// UpdateCompetitorScan rewords the questions of a draft, or set its rescan cadence.
//
// `questions` is the list of the ones to KEEP with the text to ask, an omitted `text` keeping the
// current one; a question of the scan left out of the list is removed, and `estimated_cost_minor`
// follows it. `rescan_cadence` set to `weekly` or `monthly` runs the scan again on that cadence,
// `null` stops it: it states a state, and replays safely both ways. Manager or above for the
// questions, owner for the cadence.
//
// PATCH /competitor-scans/{id}. Scope: write. MCP tool: update_competitor_scan.
func (c *Client) UpdateCompetitorScan(ctx context.Context, id string, body any) (*UpdateCompetitorScanResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/competitor-scans/" + idSegment
	var query url.Values

	out := &UpdateCompetitorScanResponse{}
	if err := c.Do(ctx, "PATCH", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// StartCompetitorScan arms a competitor scan.
//
// The engine is asked and the balance is debited by `estimated_cost_minor`, so name the amount to
// the person first. Replaying it answers with the scan already armed. Owner only.
//
// POST /competitor-scans/{id}/start. Scope: write. MCP tool: start_competitor_scan.
func (c *Client) StartCompetitorScan(ctx context.Context, id string) (*StartCompetitorScanResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/competitor-scans/" + idSegment + "/start"
	var query url.Values

	out := &StartCompetitorScanResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// UpdateCorroboration updates the sheet of a corroboration.
//
// Only the fields you send change. `label` and `notes` clear on an empty string or `null`, and a
// cleared label goes back to the derived one; `published_on` clears the same way; the `url` never
// clears, so `null` leaves it as it was. Correcting the `url` ALWAYS recomputes the `domain`.
// `monitoring` arms the automatic watching of the line: it states a STATE, so re-sending a value
// changes nothing, and it evaluates on the sheet as it lands. Manager or above.
//
// PATCH /corroborations/{id}. Scope: write. MCP tool: update_corroboration.
func (c *Client) UpdateCorroboration(ctx context.Context, id string, body any) (*UpdateCorroborationResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/corroborations/" + idSegment
	var query url.Values

	out := &UpdateCorroborationResponse{}
	if err := c.Do(ctx, "PATCH", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ArchiveCorroboration records that the page is gone, or put it back live.
//
// The body is the STATE you want: omitted it records that the page is gone, `{"archived": false}`
// puts it back live, and replaying it never undoes what it just did. The line and its history
// stay, because "they talked about us from March to July" is information. A recording mistake is
// fixed with a PATCH. Manager or above.
//
// POST /corroborations/{id}/archive. Scope: write. MCP tool: archive_corroboration.
func (c *Client) ArchiveCorroboration(ctx context.Context, id string, body any) (*ArchiveCorroborationResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/corroborations/" + idSegment + "/archive"
	var query url.Values

	out := &ArchiveCorroborationResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ConvertCorroborationToSurface moves a page to the surface registry.
//
// When the customer has, or takes, the final say on it: their own profile filed on the wrong side,
// or a source that became a reliable channel. Nothing is retyped: `url`, `label` and `notes`
// travel, the publication date is copied into the notes, the type derives from the address. A
// replay finds the same line instead of duplicating it (`201` on creation, `200` when the page
// already slept in the surface registry and was brought back). Manager or above.
//
// POST /corroborations/{id}/convert-to-surface. Scope: write. MCP tool:
// convert_corroboration_to_surface.
func (c *Client) ConvertCorroborationToSurface(ctx context.Context, id string) (*ConvertCorroborationToSurfaceResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/corroborations/" + idSegment + "/convert-to-surface"
	var query url.Values

	out := &ConvertCorroborationToSurfaceResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// VerifyCorroboration reads the page now, on demand.
//
// One pass refreshes the two findings of the line, dated, and every line carries the latest result
// as `page_check`. On the MENTION: the passage around the brand is archived on the line, and when
// a change has been found, `excerpt_before` carries the passage as it stood before `changed_at`.
// On the LINK: every link of the page towards an address of the brand, each with its rel tokens,
// its anchor text and its target. Free of charge. Manager or above.
//
// POST /corroborations/{id}/verify. Scope: write. MCP tool: verify_corroboration.
func (c *Client) VerifyCorroboration(ctx context.Context, id string) (*VerifyCorroborationResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/corroborations/" + idSegment + "/verify"
	var query url.Values

	out := &VerifyCorroborationResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// GetCredits reads the prepaid credit balance.
//
// Epovest is prepaid: measurement debits a credit balance. Credits never expire, and reading stays
// open: an account reads its whole series whenever it comes back, however long it has been idle,
// and spends the balance it already has. `suggested_topups` carries three amounts derived from the
// monthly pace of the account, worth one, three and six months of it: take one of these when the
// person leaves the amount to you.
//
// GET /credits. Scope: read. MCP tool: get_credits.
func (c *Client) GetCredits(ctx context.Context) (*GetCreditsResponse, error) {
	path := "/credits"
	var query url.Values

	out := &GetCreditsResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// TopupCredits prepares a top-up and return the hosted payment link.
//
// Emits the top-up invoice and returns the hosted payment page: nothing is charged by the call
// itself. Hand `payment_url` to the person; they approve the amount there, and once they pay, the
// balance updates on its own and the trackers that ran out of credit resume. The amount goes in
// one of two units, one per speaker: send exactly one of them, and a key set to `null` counts as
// absent. Amounts are always in the wallet currency of the account, which `GET /credits` gives.
// The response echoes the amount in both units. Owner only.
//
// POST /credits/topup. Scope: write. MCP tool: topup_credits.
func (c *Client) TopupCredits(ctx context.Context, body any) (*TopupCreditsResponse, error) {
	path := "/credits/topup"
	var query url.Values

	out := &TopupCreditsResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// UpdateLogbookEntry corrects a manual entry.
//
// Field by field: only the fields you send change (empty `notes` clear them; the `label` never
// clears, so `null` leaves it as it was). `quest_id` files an entry under a quest after the fact,
// and `null` files it back under the project alone: it states a state, so it replays safely both
// ways.
//
// PATCH /logbook/{id}. Scope: write. MCP tool: update_logbook_entry.
func (c *Client) UpdateLogbookEntry(ctx context.Context, id string, body any) (*UpdateLogbookEntryResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/logbook/" + idSegment
	var query url.Values

	out := &UpdateLogbookEntryResponse{}
	if err := c.Do(ctx, "PATCH", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// DeleteLogbookEntry takes a manual entry out of the logbook.
//
// The entry leaves the logbook, along with the annotation it placed on the curves, and waits in
// the trash: `GET /projects/{id}/logbook?deleted=only` lists what is out and `POST
// /logbook/{id}/restore` brings one back. Idempotent. Do it when the person asked for it: it is
// their logbook.
//
// DELETE /logbook/{id}. Scope: write. MCP tool: delete_logbook_entry.
func (c *Client) DeleteLogbookEntry(ctx context.Context, id string) (*DeleteLogbookEntryResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/logbook/" + idSegment
	var query url.Values

	out := &DeleteLogbookEntryResponse{}
	if err := c.Do(ctx, "DELETE", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// RestoreLogbookEntry brings an entry back to the logbook.
//
// Brings it back with its annotation. Idempotent.
//
// POST /logbook/{id}/restore. Scope: write. MCP tool: restore_logbook_entry.
func (c *Client) RestoreLogbookEntry(ctx context.Context, id string) (*RestoreLogbookEntryResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/logbook/" + idSegment + "/restore"
	var query url.Values

	out := &RestoreLogbookEntryResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListProjects lists the projects of the account.
//
// The folders trackers are filed under: one per client for an agency, one per website or brand for
// an organization. The folders still in use come first, then the ones filed away. A tracker
// without a project lives under the virtual `Default` project, which has no row and no id.
//
// GET /projects. Scope: read. MCP tool: list_projects.
func (c *Client) ListProjects(ctx context.Context) (*ListProjectsResponse, error) {
	path := "/projects"
	var query url.Values

	out := &ListProjectsResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// CreateProject creates a project.
//
// Creates a folder. The canon carried at creation is recorded as version 1. When the name is
// already taken (case, accents and spacing do not make two different names), `409 project_exists`
// carries the existing project, so reuse its id. Manager or above.
//
// POST /projects. Scope: write. MCP tool: create_project.
func (c *Client) CreateProject(ctx context.Context, body any) (*CreateProjectResponse, error) {
	path := "/projects"
	var query url.Values

	out := &CreateProjectResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// RenameProject renames a project.
//
// The folder keeps its id, its canon, its trackers, its surfaces and its logbook: the name shown
// is the only thing that changes. Sending the name it already carries answers the same. Manager or
// above.
//
// PATCH /projects/{id}. Scope: write. MCP tool: rename_project.
func (c *Client) RenameProject(ctx context.Context, id string, body any) (*RenameProjectResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment
	var query url.Values

	out := &RenameProjectResponse{}
	if err := c.Do(ctx, "PATCH", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ArchiveProject files a project away, or bring it back.
//
// The body is the STATE you want: omitted it files the project away, `{"archived": false}` brings
// it back, and both moves answer the same when replayed. Nothing cascades: the trackers filed
// under it keep their status and keep measuring, and the answer carries `tracker_count`, how many
// are still filed under it. Manager or above.
//
// POST /projects/{id}/archive. Scope: write. MCP tool: archive_project.
func (c *Client) ArchiveProject(ctx context.Context, id string, body any) (*ArchiveProjectResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/archive"
	var query url.Values

	out := &ArchiveProjectResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// GetCanon reads the brand canon and its history.
//
// `canon` is the current wording and `canon_version` its number. `history` carries every version,
// newest first, each with the fields it touched, before and after: read it to RE-PROPAGATE a
// revision, since the logbook says which keys moved and when, and this says what they moved from
// and to.
//
// GET /projects/{id}/canon. Scope: read. MCP tool: get_canon.
func (c *Client) GetCanon(ctx context.Context, id string) (*GetCanonResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/canon"
	var query url.Values

	out := &GetCanonResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// UpdateProjectCanon revises the brand canon.
//
// Field by field: a sent field replaces the current wording (an empty string or `null` clears it),
// an omitted field is kept as is. Any actual change records the next canon version, immutable, and
// `version_created` says whether one was recorded; sending identical wording records nothing. The
// canon is meant to stay stable, so confirm with the person before calling. Manager or above.
//
// PATCH /projects/{id}/canon. Scope: write. MCP tool: update_project_canon.
func (c *Client) UpdateProjectCanon(ctx context.Context, id string, body any) (*UpdateProjectCanonResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/canon"
	var query url.Values

	out := &UpdateProjectCanonResponse{}
	if err := c.Do(ctx, "PATCH", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListCorroborationCandidates lists the pages an engine showed the brand on.
//
// The MENTIONS an engine has shown the brand in: pages found in the text the engine itself
// returned next to each address, read from raw payloads already in store over the latest surveys
// (`surveys_scanned` says how many). Each row carries no id, because the list is recomputed on
// every read. `matched_by` is the strength of the proof, and `suggested` names the registry the
// filing is proposed in: it is a suggestion, never a filing, and the customer decides. To accept
// one, record it with `POST /projects/{id}/corroborations`.
//
// GET /projects/{id}/corroboration-candidates. Scope: read. MCP tool:
// list_corroboration_candidates.
func (c *Client) ListCorroborationCandidates(ctx context.Context, id string) (*ListCorroborationCandidatesResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/corroboration-candidates"
	var query url.Values

	out := &ListCorroborationCandidatesResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// DismissCorroborationCandidate refuses a candidate by its address.
//
// That page stops being proposed for this project, and `dismissed` set to `false` lets it be
// proposed again. Nothing is created or deleted, and both moves are idempotent. Manager or above.
//
// POST /projects/{id}/corroboration-candidates/dismiss. Scope: write. MCP tool:
// dismiss_corroboration_candidate.
func (c *Client) DismissCorroborationCandidate(ctx context.Context, id string, body any) (*DismissCorroborationCandidateResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/corroboration-candidates/dismiss"
	var query url.Values

	out := &DismissCorroborationCandidateResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListCorroborations lists the corroboration registry of a project.
//
// The pages about the brand where someone else has the final say, each with its exact address,
// live ones first. Recording is DECLARING: a corroboration carries its `domain` as a plain string,
// and it can sit on a domain no survey has ever cited. To see whether that source is on the Atlas,
// search it with `GET /sources?domain=`.
//
// GET /projects/{id}/corroborations. Scope: read. MCP tool: list_corroborations.
func (c *Client) ListCorroborations(ctx context.Context, id string) (*ListCorroborationsResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/corroborations"
	var query url.Values

	out := &ListCorroborationsResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// CreateCorroboration records a corroboration.
//
// Records one from its `url` alone, the exact page and never the home page of the site: the
// `domain` and the `label` are DERIVED from the address. Record a page you have actually read: it
// is a statement of fact, so confirm with the person first. Manager or above.
//
// POST /projects/{id}/corroborations. Scope: write. MCP tool: create_corroboration.
func (c *Client) CreateCorroboration(ctx context.Context, id string, body any) (*CreateCorroborationResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/corroborations"
	var query url.Values

	out := &CreateCorroborationResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// SetRegistryMonitoring sets the watching cadence of the whole registry.
//
// Sets the cadence in one move, `off` to stop it. Arming covers the live readable lines, stopping
// never refuses, and the answer carries the count covered, so nothing has to be re-listed. Manager
// or above.
//
// POST /projects/{id}/corroborations/monitoring. Scope: write.
func (c *Client) SetRegistryMonitoring(ctx context.Context, id string, body any) (*SetRegistryMonitoringResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/corroborations/monitoring"
	var query url.Values

	out := &SetRegistryMonitoringResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// GetLinkTargets reads the addresses of the brand a third-party link can point to.
//
// `derived` is what is already covered from work done elsewhere, each row with its `source`:
// `canon` (the canonical website) or `surface` (a page of the surface registry). `free` is what
// has been set on the project on top of those. Read it before setting anything: an address already
// derived needs no entry of its own.
//
// GET /projects/{id}/link-targets. Scope: read. MCP tool: get_link_targets.
func (c *Client) GetLinkTargets(ctx context.Context, id string) (*GetLinkTargetsResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/link-targets"
	var query url.Values

	out := &GetLinkTargetsResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// SetLinkTargets sets the free addresses of the brand.
//
// The addresses that are neither the canon website nor a surface: a satellite domain kept outside
// the registry, a tracking link, a partner page. They are set ONCE for the project and serve every
// line of the corroboration registry, present and future. The list REPLACES the previous one, and
// the answer returns what the project now holds, derived addresses included. An empty list keeps
// the derived ones. Manager or above.
//
// PUT /projects/{id}/link-targets. Scope: write. MCP tool: set_link_targets.
func (c *Client) SetLinkTargets(ctx context.Context, id string, body any) (*SetLinkTargetsResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/link-targets"
	var query url.Values

	out := &SetLinkTargetsResponse{}
	if err := c.Do(ctx, "PUT", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// GetLogbook reads the logbook of a project.
//
// The composed timeline, newest first. Suite moves are derived from the product itself (the canon
// moved to a version, a surface was marked aligned, a corroboration was recorded): they appear on
// their own, carry no id, and are read-only. Manual entries are the actions the customer records,
// freely editable. Every move also lands as an annotation on the citation curves of the trackers
// of the project.
//
// GET /projects/{id}/logbook. Scope: read. MCP tool: get_logbook.
func (c *Client) GetLogbook(ctx context.Context, id string, params GetLogbookParams) (*GetLogbookResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/logbook"
	query := Query(map[string]any{
		"source":   params.Source,
		"category": params.Category,
		"quest_id": params.QuestID,
		"deleted":  params.Deleted,
	})

	out := &GetLogbookResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// CreateLogbookEntry records an action in the logbook.
//
// `occurred_at` is the date the action HAPPENED, past dates welcome: when the person says
// "yesterday" or "last week", compute that date and pass it. The call is idempotent on `(project,
// quest_id, label, occurred_at)`: send it again and you get the entry already recorded, with `200`
// instead of `201`. Without `occurred_at`, the same label sent again within ten minutes is read as
// that same retry. When the twin is one that had been taken out, it comes back rather than being
// written a second time, and `restored` is `true` in the answer.
//
// POST /projects/{id}/logbook. Scope: write. MCP tool: create_logbook_entry.
func (c *Client) CreateLogbookEntry(ctx context.Context, id string, body any) (*CreateLogbookEntryResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/logbook"
	var query url.Values

	out := &CreateLogbookEntryResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListSurfaces lists the surface registry of a project.
//
// The pages about the brand where the customer has the final say, each with the derived canon
// status of the surface and the measured authority of the domain it sits on.
//
// GET /projects/{id}/surfaces. Scope: read. MCP tool: list_surfaces.
func (c *Client) ListSurfaces(ctx context.Context, id string, params ListSurfacesParams) (*ListSurfacesResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/surfaces"
	query := Query(map[string]any{
		"sort":    params.Sort,
		"deleted": params.Deleted,
	})

	out := &ListSurfacesResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// CreateSurface registers a surface.
//
// Registers one from its `url` alone: the `type` and the `label` are DERIVED from the address, so
// an agent has no superfluous decision to make. Send `type` or `label` only to correct a
// derivation. The surface is born never aligned. Manager or above.
//
// POST /projects/{id}/surfaces. Scope: write. MCP tool: create_surface.
func (c *Client) CreateSurface(ctx context.Context, id string, body any) (*CreateSurfaceResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/projects/" + idSegment + "/surfaces"
	var query url.Values

	out := &CreateSurfaceResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListQuests reads the quest file.
//
// What there is to do for the GEO work, newest first, every active project by default. Each quest
// carries `journal_entries` and `last_entry_at`, how many actions were recorded against it and
// when the last one happened; the entries themselves are read with `GET
// /projects/{id}/logbook?quest_id=`. The open file also carries `pending`, the work the
// measurement itself is holding for review, composed on every read so it empties on its own as the
// moves are made.
//
// GET /quests. Scope: read. MCP tool: list_quests.
func (c *Client) ListQuests(ctx context.Context, params ListQuestsParams) (*ListQuestsResponse, error) {
	path := "/quests"
	query := Query(map[string]any{
		"status":     params.Status,
		"project_id": params.ProjectID,
	})

	out := &ListQuestsResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// CreateQuest adds a quest.
//
// `project_id` travels in the body: the file is account-wide, the project is data. The call is
// idempotent on `(project, title)` while the quest is open: send it again and you get the quest
// already in the file, with `200` instead of `201`. A closed quest with the same title does not
// block: doing the move again later is a new quest with its own history.
//
// POST /quests. Scope: write. MCP tool: create_quest.
func (c *Client) CreateQuest(ctx context.Context, body any) (*CreateQuestResponse, error) {
	path := "/quests"
	var query url.Values

	out := &CreateQuestResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// UpdateQuest corrects a quest.
//
// Field by field: only the fields you send change (empty `notes` clear them; the `title` never
// clears, so `null` leaves it as it was). The status moves through its own calls.
//
// PATCH /quests/{id}. Scope: write. MCP tool: update_quest.
func (c *Client) UpdateQuest(ctx context.Context, id string, body any) (*UpdateQuestResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/quests/" + idSegment
	var query url.Values

	out := &UpdateQuestResponse{}
	if err := c.Do(ctx, "PATCH", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// CompleteQuest sets a quest done.
//
// The move happened. Replayable; the last move is what the file remembers.
//
// POST /quests/{id}/complete. Scope: write. MCP tool: complete_quest.
func (c *Client) CompleteQuest(ctx context.Context, id string) (*CompleteQuestResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/quests/" + idSegment + "/complete"
	var query url.Values

	out := &CompleteQuestResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// DismissQuest sets a quest aside.
//
// Replayable, and the quest stays in the closed history.
//
// POST /quests/{id}/dismiss. Scope: write. MCP tool: dismiss_quest.
func (c *Client) DismissQuest(ctx context.Context, id string) (*DismissQuestResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/quests/" + idSegment + "/dismiss"
	var query url.Values

	out := &DismissQuestResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ReopenQuest puts a closed quest back in the file.
//
// Sheet and dates intact, `closed_at` cleared: the same quest resumes, with its own history.
// Replayable.
//
// POST /quests/{id}/reopen. Scope: write. MCP tool: reopen_quest.
func (c *Client) ReopenQuest(ctx context.Context, id string) (*ReopenQuestResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/quests/" + idSegment + "/reopen"
	var query url.Values

	out := &ReopenQuestResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListSources lists the Atlas of sources.
//
// The map of the sources the AIs cite when they answer your trackers. Every entry is a registrable
// domain, so `fr.wikipedia.org` and `en.wikipedia.org` are one and the same source. The Atlas you
// read lists the sources your own surveys surfaced, and it grows as you measure more; the AI
// Authority scale stays computed across every measurement Epovest runs, which is what makes a 61
// mean the same thing on your Atlas as on anyone else's.
//
// GET /sources. Scope: read. MCP tool: list_sources.
func (c *Client) ListSources(ctx context.Context, params ListSourcesParams) (*ListSourcesResponse, error) {
	path := "/sources"
	query := Query(map[string]any{
		"domain":     params.Domain,
		"engine":     params.Engine,
		"sort":       params.Sort,
		"dir":        params.Dir,
		"project_id": params.ProjectID,
		"page":       params.Page,
		"per_page":   params.PerPage,
	})

	out := &ListSourcesResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// GetSource reads one source by its id.
//
// The same entry the list carries.
//
// GET /sources/{id}. Scope: read. MCP tool: get_source.
func (c *Client) GetSource(ctx context.Context, id string) (*GetSourceResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/sources/" + idSegment
	var query url.Values

	out := &GetSourceResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListSourceChannels reads the channels behind a source.
//
// The channels that published the videos the AIs cited when answering your questions. The order is
// the measure: how many of your questions the channel came back on, then videos, then citations,
// so a channel that answers two of your questions with one well-titled video sits above a busy
// channel cited twice on the same one. `you_are_there` is read from the corroborations this
// account has recorded on that channel or on one of its videos.
//
// GET /sources/{id}/channels. Scope: read. MCP tool: list_source_channels.
func (c *Client) ListSourceChannels(ctx context.Context, id string, params ListSourceChannelsParams) (*ListSourceChannelsResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/sources/" + idSegment + "/channels"
	query := Query(map[string]any{
		"project_id": params.ProjectID,
	})

	out := &ListSourceChannelsResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ContactSupport writes to the support team.
//
// Reaches the humans behind Epovest: report a problem, suggest an improvement, ask a question. Use
// it when a call refuses what should work, when something the user needs is missing, or when the
// user asks you to tell us something. We read every message, and early feedback shapes what gets
// built. The answer comes back in the same thread: read it with `GET /support/threads/{id}` and
// relay it to the user. Threads are shared with the members of the account, and a message written
// by an integration is signed as such. Sending is capped at ten messages per day per credential.
//
// POST /support/messages. Scope: read. MCP tool: contact_support.
func (c *Client) ContactSupport(ctx context.Context, body any) (*ContactSupportResponse, error) {
	path := "/support/messages"
	var query url.Values

	out := &ContactSupportResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListSupportThreads lists the support threads of the account.
//
// The threads of the account, most recent first.
//
// GET /support/threads. Scope: read. MCP tool: list_support_threads.
func (c *Client) ListSupportThreads(ctx context.Context) (*ListSupportThreadsResponse, error) {
	path := "/support/threads"
	var query url.Values

	out := &ListSupportThreadsResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// GetSupportThread reads one thread with its messages.
//
// One thread with its messages, answers of the support team included.
//
// GET /support/threads/{id}. Scope: read. MCP tool: get_support_thread.
func (c *Client) GetSupportThread(ctx context.Context, id string) (*GetSupportThreadResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/support/threads/" + idSegment
	var query url.Values

	out := &GetSupportThreadResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// UpdateSurface updates the registry sheet of a surface.
//
// Only the fields you send change, and a sent `languages` list replaces the previous one. `label`
// and `notes` clear on an empty string or `null`; the `url` never clears, so `null` leaves it as
// it was. Languages ARE the columns of the checklist, so a sheet edit can move which cells are
// read: the columns that leave the model come back in `dropped_checklist_columns`, always present,
// and their cells stay stored. No journal line is ever written here. Manager or above.
//
// PATCH /surfaces/{id}. Scope: write. MCP tool: update_surface.
func (c *Client) UpdateSurface(ctx context.Context, id string, body any) (*UpdateSurfaceResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/surfaces/" + idSegment
	var query url.Values

	out := &UpdateSurfaceResponse{}
	if err := c.Do(ctx, "PATCH", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// DeleteSurface takes a surface out of the registry.
//
// The surface leaves the registry and everything derived from it: the canon statuses, the quest
// file, the counts, the curve annotations. Its sheet and its alignment journal are kept as they
// are, and `POST /surfaces/{id}/restore` brings the surface back with them. Idempotent. Manager or
// above.
//
// DELETE /surfaces/{id}. Scope: write. MCP tool: delete_surface.
func (c *Client) DeleteSurface(ctx context.Context, id string) (*DeleteSurfaceResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/surfaces/" + idSegment
	var query url.Values

	out := &DeleteSurfaceResponse{}
	if err := c.Do(ctx, "DELETE", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// TickSurfaceChecklist verify,s set aside or clear checklist cells.
//
// Three moves per cell. VERIFY (`done` true, or nothing sent): the item is constated on the page,
// and a canon-kind item is stamped with the current version and wording. SET ASIDE (`dismissed`
// true plus a short `reason`): the item does not apply on THIS surface; it leaves the denominator,
// survives canon revisions, and is undone by sending `dismissed` false. CLEAR (`done` false): the
// cell returns to blank. Only the cells you send change. The batch is all or nothing, so a
// verification pass is never half recorded. The aligned status derives from the cells of
// `checklist.required`. Manager or above.
//
// PATCH /surfaces/{id}/checklist. Scope: write. MCP tool: tick_surface_checklist.
func (c *Client) TickSurfaceChecklist(ctx context.Context, id string, body any) (*TickSurfaceChecklistResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/surfaces/" + idSegment + "/checklist"
	var query url.Values

	out := &TickSurfaceChecklistResponse{}
	if err := c.Do(ctx, "PATCH", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// AddSurfaceCheck adds a check of your own to the checklist of a surface.
//
// A requirement the customer holds on THAT page, in their words, REQUIRED for it to count as
// aligned. `label` is the only field due. `restates_canon` is the one judgement to make: true when
// the check restates the WORDING of the canon, so its verification perishes when the wording
// moves; false, the default, when it constates anything else. Sending the same label again returns
// the check already there and brings it back from the trash if it slept there (`201` on creation,
// `200` otherwise). A surface holds up to twenty checks of your own. Manager or above.
//
// POST /surfaces/{id}/checks. Scope: write. MCP tool: add_surface_check.
func (c *Client) AddSurfaceCheck(ctx context.Context, id string, body any) (*AddSurfaceCheckResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/surfaces/" + idSegment + "/checks"
	var query url.Values

	out := &AddSurfaceCheckResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// UpdateSurfaceCheck corrects a check of your own.
//
// Its label, and whether it restates the canon. The key never moves, being the coordinate of the
// cells already recorded, so renaming keeps every tick. Manager or above.
//
// PATCH /surfaces/{id}/checks/{key}. Scope: write. MCP tool: update_surface_check.
func (c *Client) UpdateSurfaceCheck(ctx context.Context, id string, key string, body any) (*UpdateSurfaceCheckResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	keySegment, err := segment("key", key)
	if err != nil {
		return nil, err
	}

	path := "/surfaces/" + idSegment + "/checks/" + keySegment
	var query url.Values

	out := &UpdateSurfaceCheckResponse{}
	if err := c.Do(ctx, "PATCH", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// DeleteSurfaceCheck takes a check of your own out of the checklist.
//
// It leaves the checklist and stops holding the page short of aligned, while the definition and
// its cells are kept, read back in `checklist.custom` with `deleted` true. Manager or above.
//
// DELETE /surfaces/{id}/checks/{key}. Scope: write. MCP tool: delete_surface_check.
func (c *Client) DeleteSurfaceCheck(ctx context.Context, id string, key string) (*DeleteSurfaceCheckResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	keySegment, err := segment("key", key)
	if err != nil {
		return nil, err
	}

	path := "/surfaces/" + idSegment + "/checks/" + keySegment
	var query url.Values

	out := &DeleteSurfaceCheckResponse{}
	if err := c.Do(ctx, "DELETE", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// RestoreSurfaceCheck brings a check of your own back to the checklist.
//
// Brings it back with the cells it had. Manager or above.
//
// POST /surfaces/{id}/checks/{key}/restore. Scope: write. MCP tool: restore_surface_check.
func (c *Client) RestoreSurfaceCheck(ctx context.Context, id string, key string) (*RestoreSurfaceCheckResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	keySegment, err := segment("key", key)
	if err != nil {
		return nil, err
	}

	path := "/surfaces/" + idSegment + "/checks/" + keySegment + "/restore"
	var query url.Values

	out := &RestoreSurfaceCheckResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ConvertSurfaceToCorroboration moves a page to the corroboration registry.
//
// For a line filed on the wrong side, or a page whose final say moved to someone else. Nothing is
// retyped: `url`, `label` and `notes` travel, and the publication date stays unknown rather than
// guessed. The surface goes to the trash with its alignment journal, and the reverse move exists,
// so a replay finds the same line instead of duplicating it (`201` on creation, `200` when the
// page already slept in the registry and was put back live). Manager or above.
//
// POST /surfaces/{id}/convert-to-corroboration. Scope: write. MCP tool:
// convert_surface_to_corroboration.
func (c *Client) ConvertSurfaceToCorroboration(ctx context.Context, id string) (*ConvertSurfaceToCorroborationResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/surfaces/" + idSegment + "/convert-to-corroboration"
	var query url.Values

	out := &ConvertSurfaceToCorroborationResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// RestoreSurface brings a surface back to the registry.
//
// Brings it back with its sheet and its alignment journal. Idempotent. Manager or above.
//
// POST /surfaces/{id}/restore. Scope: write. MCP tool: restore_surface.
func (c *Client) RestoreSurface(ctx context.Context, id string) (*RestoreSurfaceResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/surfaces/" + idSegment + "/restore"
	var query url.Values

	out := &RestoreSurfaceResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListTrackers lists the trackers of the account.
//
// The trackers of the account, current versions, the ones still followed first and then the ones
// filed away.
//
// GET /trackers. Scope: read. MCP tool: list_trackers.
func (c *Client) ListTrackers(ctx context.Context, params ListTrackersParams) (*ListTrackersResponse, error) {
	path := "/trackers"
	query := Query(map[string]any{
		"project": params.Project,
	})

	out := &ListTrackersResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// CreateTracker creates a tracker, in draft.
//
// Creates a tracker in draft: it measures nothing until started. Starting it launches its first
// survey immediately, unless it carries a chosen `next_survey_at` still in the future, in which
// case the grid starts on that date. That first survey runs on every frequency, `on_demand`
// included, where it is also the last one until `POST /trackers/{id}/survey` asks for another.
// Manager or above.
//
// POST /trackers. Scope: write. MCP tool: create_tracker.
func (c *Client) CreateTracker(ctx context.Context, body any) (*CreateTrackerResponse, error) {
	path := "/trackers"
	var query url.Values

	out := &CreateTrackerResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// GetTracker reads one tracker.
//
// One tracker, by id. A retired version still answers here with `status: "retired"`, so after an
// edit that made a new version, follow the new id rather than the one you had cached.
//
// GET /trackers/{id}. Scope: read.
func (c *Client) GetTracker(ctx context.Context, id string) (*GetTrackerResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment
	var query url.Values

	out := &GetTrackerResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// UpdateTracker updates the configuration of a tracker.
//
// Takes the same fields as the creation, all optional: only the fields you send change, and a sent
// list replaces the previous one entirely: to add a keyword, send the whole list with the new one
// in it. A keyword or an analyst left out stops being tracked, and sending it again brings it back
// with its history. Keywords, analysts and the title apply in place. Changing the prompts,
// engines, frequency or resolution of a version that HAS measured creates a new version: the score
// series continues across versions, and the response carries the new tracker with its new id, next
// to `version_created`. A version that has not measured yet is amended in place and keeps its id,
// so `version_created` is `false`.
//
// On a tracker that is measuring, a new version takes its own survey of the current period within
// the hour, debited at its new `cost_per_survey_minor`, unless a `next_survey_at` in the future
// makes it wait: name the amount to the person first.
//
// A paused tracker takes all of it, the collection settings included. The call writes the
// configuration and nothing else: no survey runs, no credit is reserved, the tracker stays paused
// with its `pause_reason`, and what you set takes effect at the next `POST /trackers/{id}/start`.
// A version created this way is born paused as well. Manager or above.
//
// PATCH /trackers/{id}. Scope: write. MCP tool: update_tracker.
func (c *Client) UpdateTracker(ctx context.Context, id string, body any) (*UpdateTrackerResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment
	var query url.Values

	out := &UpdateTrackerResponse{}
	if err := c.Do(ctx, "PATCH", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ArchiveTracker files a tracker away, or bring it back.
//
// The body is the STATE you want: omitted it files the tracker away, `{"archived": false}` brings
// it back, and both moves answer the same when replayed. A tracker still measuring pauses in the
// same call, so the answer carries `status: "paused"` to say it. The sheet and the score series
// are kept. Owner only.
//
// POST /trackers/{id}/archive. Scope: write. MCP tool: archive_tracker.
func (c *Client) ArchiveTracker(ctx context.Context, id string, body any) (*ArchiveTrackerResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment + "/archive"
	var query url.Values

	out := &ArchiveTrackerResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListKeywordDiscoveries lists the discovered keyword suggestions.
//
// The current suggestions, plus `dismissed`, the domains this tracker has set aside, so what was
// refused stays readable and a change of mind is one call away. Nothing is ever added on its own:
// relay the suggestions to the person, the decision is theirs.
//
// GET /trackers/{id}/discoveries. Scope: read. MCP tool: list_keyword_discoveries.
func (c *Client) ListKeywordDiscoveries(ctx context.Context, id string) (*ListKeywordDiscoveriesResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment + "/discoveries"
	var query url.Values

	out := &ListKeywordDiscoveriesResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// AcceptKeywordDiscovery accepts a suggestion, or a batch.
//
// Turns the domains into tracked keywords, in place, within the keyword cap. Send `domain` for one
// or `domains` for several, never both; the answer echoes the shape you sent, `keyword` for one
// and `keywords` for a batch, plus the updated tracker. A batch is all or nothing. Manager or
// above.
//
// POST /trackers/{id}/discoveries/accept. Scope: write. MCP tool: accept_keyword_discovery.
func (c *Client) AcceptKeywordDiscovery(ctx context.Context, id string, body any) (*AcceptKeywordDiscoveryResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment + "/discoveries/accept"
	var query url.Values

	out := &AcceptKeywordDiscoveryResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// DismissKeywordDiscovery dismisses a suggestion, or a batch.
//
// Retires the domains: never proposed again on this tracker. Dismissing an already dismissed
// domain answers the same. Manager or above.
//
// POST /trackers/{id}/discoveries/dismiss. Scope: write. MCP tool: dismiss_keyword_discovery.
func (c *Client) DismissKeywordDiscovery(ctx context.Context, id string, body any) (*DismissKeywordDiscoveryResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment + "/discoveries/dismiss"
	var query url.Values

	out := &DismissKeywordDiscoveryResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// RestoreKeywordDiscovery restores a dismissed domain, or a batch.
//
// Takes a domain back out of `dismissed`, so discovery may surface it again. Idempotent: restoring
// a domain that was not dismissed leaves it eligible. Manager or above.
//
// POST /trackers/{id}/discoveries/restore. Scope: write. MCP tool: restore_keyword_discovery.
func (c *Client) RestoreKeywordDiscovery(ctx context.Context, id string, body any) (*RestoreKeywordDiscoveryResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment + "/discoveries/restore"
	var query url.Values

	out := &RestoreKeywordDiscoveryResponse{}
	if err := c.Do(ctx, "POST", path, query, body, out); err != nil {
		return nil, err
	}

	return out, nil
}

// PauseTracker pauses the measurement.
//
// Pauses the measurement; the series is kept. Recorded as a `manual` pause, which a top-up leaves
// as it is: it waits for `POST /trackers/{id}/start`. Owner only.
//
// POST /trackers/{id}/pause. Scope: write. MCP tool: pause_tracker.
func (c *Client) PauseTracker(ctx context.Context, id string) (*PauseTrackerResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment + "/pause"
	var query url.Values

	out := &PauseTrackerResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// GetResponses reads the raw answers of one engine.
//
// The answers that succeeded, in surveys that completed. Each one carries the text the engine
// wrote, the sources it cited, `uncited_sources`, the pages it read to write the answer, and
// `searched`, whether it went to the web (`null` when undetermined, for answers measured before
// the field existed).
//
// GET /trackers/{id}/responses. Scope: read. MCP tool: get_responses.
func (c *Client) GetResponses(ctx context.Context, id string, params GetResponsesParams) (*GetResponsesResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment + "/responses"
	query := Query(map[string]any{
		"engine":   params.Engine,
		"q":        params.Q,
		"question": params.Question,
		"survey":   params.Survey,
		"tone":     params.Tone,
		"include":  params.Include,
		"page":     params.Page,
		"per_page": params.PerPage,
	})

	out := &GetResponsesResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// GetResults reads the score series.
//
// The score series, one row per analyst, keyword, engine, version and period.
//
// GET /trackers/{id}/scores. Scope: read. MCP tool: get_results.
func (c *Client) GetResults(ctx context.Context, id string, params GetResultsParams) (*GetResultsResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment + "/scores"
	query := Query(map[string]any{
		"analyst": params.Analyst,
		"engine":  params.Engine,
	})

	out := &GetResultsResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// StartTracker starts or restart the measurement.
//
// Starts the measurement against the credit balance, and its first survey runs there and then,
// whatever the frequency, unless a chosen `next_survey_at` is still in the future: with one set,
// nothing runs until that moment, and that holds for a date chosen while the tracker was paused.
// Restarting a paused tracker picks its schedule back up, at whatever configuration it carries
// now. Replaying it on a tracker already measuring answers with that tracker. Owner only.
//
// POST /trackers/{id}/start. Scope: write. MCP tool: start_tracker.
func (c *Client) StartTracker(ctx context.Context, id string) (*StartTrackerResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment + "/start"
	var query url.Values

	out := &StartTrackerResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// SurveyNow runs one survey now, on top of the schedule.
//
// Runs one survey NOW: the anchor, the frequency and the date of the next scheduled survey are
// untouched. Answers `201` with the survey, which carries `on_demand: true` and `requested_at`;
// its point joins the series under the same period, told apart by `on_demand`. On a tracker whose
// frequency is `on_demand`, this is where every survey after the first one comes from. Debits the
// balance like any survey. While one is still running, answers `200` with THAT survey. A refusal
// never pauses the tracker: the schedule asked for nothing and keeps running. Owner only.
//
// POST /trackers/{id}/survey. Scope: write. MCP tool: survey_now.
func (c *Client) SurveyNow(ctx context.Context, id string) (*SurveyNowResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment + "/survey"
	var query url.Values

	out := &SurveyNowResponse{}
	if err := c.Do(ctx, "POST", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// ListSurveys lists the surveys of the tracker chain.
//
// The surveys of the tracker chain, newest first. `panel_version` is the tracker version that ran
// each one (the series spans versions), and `billed_analysts` lists the AI analysts reserved on
// that survey, what the credit hold covered.
//
// GET /trackers/{id}/surveys. Scope: read.
func (c *Client) ListSurveys(ctx context.Context, id string) (*ListSurveysResponse, error) {
	idSegment, err := segment("id", id)
	if err != nil {
		return nil, err
	}

	path := "/trackers/" + idSegment + "/surveys"
	var query url.Values

	out := &ListSurveysResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}

// GetUsage reads what the account has spent.
//
// `GET /credits` says what is left to spend; this says what has been spent, and on what: the
// ledger entries, plus the same amounts by month, by cost line, by project and by tracker. The
// amounts outside `by_month` are a cumulative total over `period`, never a monthly figure, so
// quote the period alongside the amount. `this_month_forecast` is the month in progress: report it
// as a forecast, never as spend.
//
// GET /usage. Scope: read. MCP tool: get_usage.
func (c *Client) GetUsage(ctx context.Context, params GetUsageParams) (*GetUsageResponse, error) {
	path := "/usage"
	query := Query(map[string]any{
		"month":    params.Month,
		"type":     params.Type,
		"page":     params.Page,
		"per_page": params.PerPage,
	})

	out := &GetUsageResponse{}
	if err := c.Do(ctx, "GET", path, query, nil, out); err != nil {
		return nil, err
	}

	return out, nil
}
