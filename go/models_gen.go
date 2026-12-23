// FICHIER GENERE, ne pas editer : `go run .` dans scripts/generate le reecrit depuis
// docs/openapi.yaml, la description de l'API que ce SDK parle.

package epovest

// Error.
type Error struct {
	// Error: The slug of the refusal, stable enough to branch on without parsing the message.
	Error string `json:"error"`
	// Message: A human sentence saying what happened.
	Message string `json:"message"`
}

// Pagination.
type Pagination struct {
	Page    int `json:"page"`
	PerPage int `json:"per_page"`
	Total   int `json:"total"`
	Pages   int `json:"pages"`
}

// ArchiveState: The STATE you want. Omitted, it files away; both moves answer the same when
// replayed.
type ArchiveState struct {
	Archived *bool `json:"archived,omitempty"`
}

// Engine: The AI assistants the questions are asked to.
type Engine string

const (
	EngineChatgpt    Engine = "chatgpt"
	EngineClaude     Engine = "claude"
	EngineGemini     Engine = "gemini"
	EnginePerplexity Engine = "perplexity"
	EngineMistral    Engine = "mistral"
	EngineGrok       Engine = "grok"
)

// SurveyFrequency: The pace of the surveys. `on_demand` puts the tracker on no schedule: starting
// it runs one survey, and every survey after that comes from `POST /trackers/{id}/survey`.
type SurveyFrequency string

const (
	SurveyFrequencyMonthly  SurveyFrequency = "monthly"
	SurveyFrequencyWeekly   SurveyFrequency = "weekly"
	SurveyFrequencyDaily    SurveyFrequency = "daily"
	SurveyFrequencyOnDemand SurveyFrequency = "on_demand"
)

// SurveyResolution: Repetitions of every question per engine and survey: `hd`=1, `full_hd`=3,
// `4k`=6, `8k`=9.
type SurveyResolution string

const (
	SurveyResolutionHd     SurveyResolution = "hd"
	SurveyResolutionFullHd SurveyResolution = "full_hd"
	SurveyResolution4k     SurveyResolution = "4k"
	SurveyResolution8k     SurveyResolution = "8k"
)

// AnalystType: `keyword_presence` and `share_of_voice` are deterministic; `sentiment` and
// `custom_prompt` are AI analysts, billed per analyzed response.
type AnalystType string

const (
	AnalystTypeKeywordPresence AnalystType = "keyword_presence"
	AnalystTypeShareOfVoice    AnalystType = "share_of_voice"
	AnalystTypeSentiment       AnalystType = "sentiment"
	AnalystTypeCustomPrompt    AnalystType = "custom_prompt"
)

// MentionSentiment.
type MentionSentiment string

const (
	MentionSentimentPositive MentionSentiment = "positive"
	MentionSentimentNeutral  MentionSentiment = "neutral"
	MentionSentimentNegative MentionSentiment = "negative"
)

// TrackerStatus.
type TrackerStatus string

const (
	TrackerStatusDraft     TrackerStatus = "draft"
	TrackerStatusActive    TrackerStatus = "active"
	TrackerStatusPaused    TrackerStatus = "paused"
	TrackerStatusRetired   TrackerStatus = "retired"
	TrackerStatusAbandoned TrackerStatus = "abandoned"
)

// PauseReason: `manual`: the measurement was stopped on purpose, and it waits for `POST
// /trackers/{id}/start`. `credit_exhausted`: the balance no longer covered a survey when it was
// due, and a top-up resumes the tracker on its own. Null on any status other than paused.
type PauseReason string

const (
	PauseReasonManual          PauseReason = "manual"
	PauseReasonCreditExhausted PauseReason = "credit_exhausted"
)

// SurveyStatus.
type SurveyStatus string

const (
	SurveyStatusPending   SurveyStatus = "pending"
	SurveyStatusRunning   SurveyStatus = "running"
	SurveyStatusCompleted SurveyStatus = "completed"
	SurveyStatusFailed    SurveyStatus = "failed"
)

// SurfaceType: Derived from the address when a surface is registered: a page whose registrable
// domain is the canon website is `website`, a known place carries its own kind, and any other host
// is `other`, which carries the generic checklist.
type SurfaceType string

const (
	SurfaceTypeWebsite   SurfaceType = "website"
	SurfaceTypeGithub    SurfaceType = "github"
	SurfaceTypeLinkedin  SurfaceType = "linkedin"
	SurfaceTypeX         SurfaceType = "x"
	SurfaceTypeYoutube   SurfaceType = "youtube"
	SurfaceTypeWikidata  SurfaceType = "wikidata"
	SurfaceTypeDirectory SurfaceType = "directory"
	SurfaceTypeAppStore  SurfaceType = "app_store"
	SurfaceTypeOther     SurfaceType = "other"
)

// ChecklistScope: `language` is one cell per language of the surface, `site` one cell for the
// whole site.
type ChecklistScope string

const (
	ChecklistScopeLanguage ChecklistScope = "language"
	ChecklistScopeSite     ChecklistScope = "site"
)

// ChecklistItemKind: What PERISHES the tick of an item: `canon` when it restates the canon
// wording, so the tick perishes with it; `presence` when the tick holds until someone clears it.
type ChecklistItemKind string

const (
	ChecklistItemKindCanon    ChecklistItemKind = "canon"
	ChecklistItemKindPresence ChecklistItemKind = "presence"
)

// RequestChannel: Whether someone can be asked to change the page: `available` (a contact or a
// process exists), `none` (nobody to ask) or `unknown` (not filled in, the default). Three states,
// because "no channel" and "not filled in" are two different facts.
type RequestChannel string

const (
	RequestChannelAvailable RequestChannel = "available"
	RequestChannelNone      RequestChannel = "none"
	RequestChannelUnknown   RequestChannel = "unknown"
)

// MonitoringCadence: The cadence of the automatic watching of a corroboration. Each executed check
// runs the same pass as the on-demand check and debits the prepaid balance per executed check.
type MonitoringCadence string

const (
	MonitoringCadenceOff     MonitoringCadence = "off"
	MonitoringCadenceDaily   MonitoringCadence = "daily"
	MonitoringCadenceWeekly  MonitoringCadence = "weekly"
	MonitoringCadenceMonthly MonitoringCadence = "monthly"
)

// LogbookCategory.
type LogbookCategory string

const (
	LogbookCategoryContent     LogbookCategory = "content"
	LogbookCategoryTechnical   LogbookCategory = "technical"
	LogbookCategoryTranslation LogbookCategory = "translation"
	LogbookCategoryCanon       LogbookCategory = "canon"
	LogbookCategoryPress       LogbookCategory = "press"
	LogbookCategoryOther       LogbookCategory = "other"
)

// QuestStatus: A quest opens as `open` and closes as `done` (the move happened) or `dismissed`
// (the customer set it aside); both stay readable as history, and both reopen.
type QuestStatus string

const (
	QuestStatusOpen      QuestStatus = "open"
	QuestStatusDone      QuestStatus = "done"
	QuestStatusDismissed QuestStatus = "dismissed"
)

// SupportMessageKind.
type SupportMessageKind string

const (
	SupportMessageKindProblem    SupportMessageKind = "problem"
	SupportMessageKindSuggestion SupportMessageKind = "suggestion"
	SupportMessageKindQuestion   SupportMessageKind = "question"
)

// CompetitorTemplate: Which of the four questions each company gets.
type CompetitorTemplate string

const (
	CompetitorTemplateAboutReputation      CompetitorTemplate = "about_reputation"
	CompetitorTemplateAboutPrice           CompetitorTemplate = "about_price"
	CompetitorTemplateAboutCustomers       CompetitorTemplate = "about_customers"
	CompetitorTemplateComparedAlternatives CompetitorTemplate = "compared_alternatives"
)

// PlaceReach: The way in: `self_serve` to open your own page, `participate` for a forum or a
// community, `ask` for a third-party editorial site, `registry` when the page follows an official
// filing.
type PlaceReach string

const (
	PlaceReachSelfServe   PlaceReach = "self_serve"
	PlaceReachParticipate PlaceReach = "participate"
	PlaceReachAsk         PlaceReach = "ask"
	PlaceReachRegistry    PlaceReach = "registry"
)

// SpendCategory: The cost line: `survey`, `ai_analyst` (the supplement of the AI analysts grafted
// onto a check), `competitor_scan`, `corroboration_check`, and `other` for a line not named yet,
// which stays visible rather than dropping out of a total.
type SpendCategory string

const (
	SpendCategorySurvey             SpendCategory = "survey"
	SpendCategoryAIAnalyst          SpendCategory = "ai_analyst"
	SpendCategoryCompetitorScan     SpendCategory = "competitor_scan"
	SpendCategoryCorroborationCheck SpendCategory = "corroboration_check"
	SpendCategoryOther              SpendCategory = "other"
)

// EngineAuthority: What one AI grants a domain over the last 30 days, 0 to 100, where 100 is the
// source that AI cites the most.
type EngineAuthority struct {
	Engine Engine `json:"engine"`
	AA     int    `json:"aa"`
}

// ProjectRef: The project a tracker is filed under, null for the virtual `Default` project.
type ProjectRef struct {
	ID   *string `json:"id,omitempty"`
	Name *string `json:"name,omitempty"`
}

// Keyword.
type Keyword struct {
	Keyword  string `json:"keyword"`
	Favorite bool   `json:"favorite"`
}

// Tracker.
type Tracker struct {
	ID      string     `json:"id"`
	Title   string     `json:"title"`
	Project ProjectRef `json:"project"`
	// Chain: The name of the chain the versions of this tracker share.
	Chain      string           `json:"chain"`
	Version    int              `json:"version"`
	Status     TrackerStatus    `json:"status"`
	Engines    []Engine         `json:"engines"`
	Frequency  SurveyFrequency  `json:"frequency"`
	Resolution SurveyResolution `json:"resolution"`
	// Repetitions: Repetitions of every question per engine and survey, as the resolution sets them.
	Repetitions int `json:"repetitions"`
	// Prompts: The questions asked to the engines at every survey.
	Prompts      []string      `json:"prompts"`
	Keywords     []Keyword     `json:"keywords"`
	Analysts     []AnalystType `json:"analysts"`
	CustomPrompt *string       `json:"custom_prompt"`
	// Discovery: Suggests new keywords spotted in the answers. It works from the keywords of the
	// tracker, so read it back here rather than assuming it took.
	Discovery bool `json:"discovery"`
	// NotifyOnSurvey: Emails the account owner and managers each time a survey closes with fresh data.
	// On by default.
	NotifyOnSurvey bool `json:"notify_on_survey"`
	// CostPerSurveyMinor: Recalculated from the configuration on every read, in minor units of
	// `currency`.
	CostPerSurveyMinor int `json:"cost_per_survey_minor"`
	// MonthlyEstimateMinor: What a month at this configuration consumes. `0` on an `on_demand`
	// tracker, which is the true figure: nothing runs on a pace, and `cost_per_survey_minor` is what
	// one reading costs.
	MonthlyEstimateMinor int `json:"monthly_estimate_minor"`
	// Currency: The wallet currency of the account.
	Currency    string  `json:"currency"`
	CreatedAt   string  `json:"created_at"`
	ActivatedAt *string `json:"activated_at"`
	// NextSurveyAt: When the next survey runs. A past instant means within the hour; null when there
	// is no date to give, which is a tracker whose measurement is stopped and which carries no chosen
	// date, one whose first survey runs at start, a retired version, or an `on_demand` tracker, whose
	// next survey is a call rather than a date. A PAUSED tracker with a date set for later carries it:
	// that is when the measurement comes back once it is started.
	NextSurveyAt *string     `json:"next_survey_at"`
	PauseReason  PauseReason `json:"pause_reason"`
	// Archived: The FOLDER, next to the measurement rather than inside it: a filed tracker keeps its
	// status, and `GET /trackers` lists the ones still followed first.
	Archived   bool    `json:"archived"`
	ArchivedAt *string `json:"archived_at"`
}

// TrackerCreate.
type TrackerCreate struct {
	// Title: Display name.
	Title string `json:"title"`
	// Prompts: The questions asked to the engines at every survey, phrased as a customer would ask
	// them.
	Prompts    []string         `json:"prompts"`
	Engines    []Engine         `json:"engines"`
	Frequency  SurveyFrequency  `json:"frequency"`
	Resolution SurveyResolution `json:"resolution"`
	// Keywords: Names to detect in the answers, as `"Name"` or `{"keyword": "Name", "favorite":
	// true}`.
	Keywords []any         `json:"keywords,omitempty"`
	Analysts []AnalystType `json:"analysts,omitempty"`
	// CustomPrompt: The instruction of the `custom_prompt` analyst; it comes with it.
	CustomPrompt *string `json:"custom_prompt,omitempty"`
	// Discovery: Suggests new keywords spotted in the answers. It works from keywords, so send
	// `keywords[]` alongside, and check `discovery` in the answer.
	Discovery      *bool `json:"discovery,omitempty"`
	NotifyOnSurvey *bool `json:"notify_on_survey,omitempty"`
	// NextSurveyAt: When the first survey runs, ISO 8601 with a date AND a time (`2026-08-01T09:00`),
	// strictly in the future, read as UTC without an offset. Omitted, the first survey runs at start.
	// Sent on a PAUSED tracker it is kept and read back like anywhere else, and it is what makes the
	// next start wait instead of surveying right away. It goes with a frequency that has a pace: sent
	// alongside `on_demand` it answers `422`, and `POST /trackers/{id}/survey` is the move it was
	// reaching for.
	NextSurveyAt *string `json:"next_survey_at,omitempty"`
	// ProjectID: The UUID of a project of the account, or `default` for none. Omitted, the tracker
	// files under Default.
	ProjectID *string `json:"project_id,omitempty"`
}

// TrackerUpdate: Every field of the creation, all optional; a sent list replaces the previous one
// entirely.
type TrackerUpdate struct {
	// Title: Display name.
	Title *string `json:"title,omitempty"`
	// Prompts: The questions asked to the engines at every survey, phrased as a customer would ask
	// them.
	Prompts    []string          `json:"prompts,omitempty"`
	Engines    []Engine          `json:"engines,omitempty"`
	Frequency  *SurveyFrequency  `json:"frequency,omitempty"`
	Resolution *SurveyResolution `json:"resolution,omitempty"`
	// Keywords: Names to detect in the answers, as `"Name"` or `{"keyword": "Name", "favorite":
	// true}`.
	Keywords []any         `json:"keywords,omitempty"`
	Analysts []AnalystType `json:"analysts,omitempty"`
	// CustomPrompt: The instruction of the `custom_prompt` analyst; it comes with it.
	CustomPrompt *string `json:"custom_prompt,omitempty"`
	// Discovery: Suggests new keywords spotted in the answers. It works from keywords, so send
	// `keywords[]` alongside, and check `discovery` in the answer.
	Discovery      *bool `json:"discovery,omitempty"`
	NotifyOnSurvey *bool `json:"notify_on_survey,omitempty"`
	// NextSurveyAt: When the first survey runs, ISO 8601 with a date AND a time (`2026-08-01T09:00`),
	// strictly in the future, read as UTC without an offset. Omitted, the first survey runs at start.
	// Sent on a PAUSED tracker it is kept and read back like anywhere else, and it is what makes the
	// next start wait instead of surveying right away. It goes with a frequency that has a pace: sent
	// alongside `on_demand` it answers `422`, and `POST /trackers/{id}/survey` is the move it was
	// reaching for.
	NextSurveyAt *string `json:"next_survey_at,omitempty"`
	// ProjectID: The UUID of a project of the account, or `default` for none. Omitted, the tracker
	// files under Default.
	ProjectID *string `json:"project_id,omitempty"`
}

// Survey.
type Survey struct {
	ID          string       `json:"id"`
	PeriodStart string       `json:"period_start"`
	Status      SurveyStatus `json:"status"`
	// PanelVersion: The tracker version that ran it, the series spanning versions.
	PanelVersion int `json:"panel_version"`
	// OnDemand: True when the survey was asked for on the tracker rather than run by the cadence.
	OnDemand    bool    `json:"on_demand"`
	RequestedAt *string `json:"requested_at"`
	StartedAt   *string `json:"started_at"`
	CompletedAt *string `json:"completed_at"`
	// BilledAnalysts: The AI analysts reserved on that survey, snapshotted at creation, what the
	// credit hold covered. Empty when none.
	BilledAnalysts []AnalystType `json:"billed_analysts"`
}

// Score.
type Score struct {
	Analyst       AnalystType `json:"analyst"`
	Keyword       string      `json:"keyword"`
	Favorite      bool        `json:"favorite"`
	Engine        Engine      `json:"engine"`
	PanelVersion  int         `json:"panel_version"`
	PeriodStart   string      `json:"period_start"`
	OnDemand      bool        `json:"on_demand"`
	CitationRate  *float64    `json:"citation_rate"`
	WeightedScore *float64    `json:"weighted_score"`
	ShareOfVoice  *float64    `json:"share_of_voice"`
	// Sentiment: The counts of the sentiment analyst, present on its rows.
	Sentiment *struct {
		Positive *int `json:"positive,omitempty"`
		Neutral  *int `json:"neutral,omitempty"`
		Negative *int `json:"negative,omitempty"`
	} `json:"sentiment"`
	RunsCounted int    `json:"runs_counted"`
	ComputedAt  string `json:"computed_at"`
}

// ResponseSource.
type ResponseSource struct {
	URL      string `json:"url"`
	Domain   string `json:"domain"`
	Position *int   `json:"position"`
}

// ResponseMention.
type ResponseMention struct {
	Keyword   string            `json:"keyword"`
	Rank      *int              `json:"rank"`
	Linked    bool              `json:"linked"`
	Sentiment *MentionSentiment `json:"sentiment"`
}

// EngineResponse.
type EngineResponse struct {
	ID           string  `json:"id"`
	SurveyID     string  `json:"survey_id"`
	PeriodStart  string  `json:"period_start"`
	OnDemand     bool    `json:"on_demand"`
	PanelVersion int     `json:"panel_version"`
	Engine       Engine  `json:"engine"`
	Question     string  `json:"question"`
	Repetition   int     `json:"repetition"`
	Model        *string `json:"model"`
	RespondedAt  *string `json:"responded_at"`
	ResponseText *string `json:"response_text"`
	// Searched: Whether the engine went to the web to write the answer. Null when undetermined, for
	// answers measured before the field existed.
	Searched *bool `json:"searched"`
	// Sources: The pages the engine cited.
	Sources []ResponseSource `json:"sources"`
	// UncitedSources: The pages the engine read to write the answer without citing them.
	UncitedSources []ResponseSource  `json:"uncited_sources"`
	Mentions       []ResponseMention `json:"mentions"`
	// RawResponse: The full engine payload. Present when `include=raw` was asked for.
	RawResponse any `json:"raw_response,omitempty"`
}

// KeywordDiscovery.
type KeywordDiscovery struct {
	Domain string `json:"domain"`
	// Sources: How many times that domain appeared, recomputed on every read.
	Sources int `json:"sources"`
	// Keyword: The name the domain would be tracked under.
	Keyword string `json:"keyword"`
}

// DomainOrDomains: Send `domain` for one, or `domains` for several, never both. A batch is all or
// nothing, so you never have to guess which half took. The answer echoes the shape you sent.
type DomainOrDomains any

// Canon: The brand identity sheet: the text every publication reuses as is, so all mentions tell
// the same entity. It lives in ONE language per project, its canonical language, and the facts are
// language-NEUTRAL and identical everywhere.
type Canon struct {
	OneLiner *string `json:"one_liner"`
	Short    *string `json:"short"`
	Long     *string `json:"long"`
	Category *string `json:"category"`
	// Language: The canonical language, a short code like `en` or `pt-br`. Null when never declared.
	Language *string `json:"language"`
	// Perks: The ordered list of distinctive claims, written in the canonical language, meant to be
	// hammered so the engines bring them up on their own: facts that hold and can be corroborated.
	Perks []string `json:"perks"`
	// Website: The canonical address that identifies the entity, ONE URL only. A bare domain completes
	// to https, and a trailing slash is dropped.
	Website *string `json:"website"`
	// LegalName: The registered name of the company that operates the brand, with its jurisdiction
	// when it is stated: the name the AIs cross-read to anchor the entity.
	LegalName *string `json:"legal_name"`
	Address   *string `json:"address"`
	Phone     *string `json:"phone"`
	Whatsapp  *string `json:"whatsapp"`
	Email     *string `json:"email"`
}

// CanonFields: The canon, field by field. A sent field replaces the current wording, an empty
// string or `null` clears it, and an omitted field is kept as is.
type CanonFields struct {
	CanonOneLiner  *string  `json:"canon_one_liner,omitempty"`
	CanonShort     *string  `json:"canon_short,omitempty"`
	CanonLong      *string  `json:"canon_long,omitempty"`
	CanonCategory  *string  `json:"canon_category,omitempty"`
	CanonLanguage  *string  `json:"canon_language,omitempty"`
	CanonPerks     []string `json:"canon_perks,omitempty"`
	CanonWebsite   *string  `json:"canon_website,omitempty"`
	CanonLegalName *string  `json:"canon_legal_name,omitempty"`
	CanonAddress   *string  `json:"canon_address,omitempty"`
	CanonPhone     *string  `json:"canon_phone,omitempty"`
	CanonWhatsapp  *string  `json:"canon_whatsapp,omitempty"`
	CanonEmail     *string  `json:"canon_email,omitempty"`
}

// CanonVersion.
type CanonVersion struct {
	Version   int     `json:"version"`
	Author    *string `json:"author"`
	CreatedAt string  `json:"created_at"`
	// Initial: True on version 1, which has nothing before it.
	Initial bool `json:"initial"`
	// Changes: One entry per field that version touched, with the raw values: `perks` comes back as
	// its ordered list and `language` as its short code. `before` is the wording the version replaced,
	// which is the string to find on a page that still carries it.
	Changes []struct {
		Field  string `json:"field"`
		Before any    `json:"before"`
		After  any    `json:"after"`
	} `json:"changes"`
}

// Project.
type Project struct {
	ID           string `json:"id"`
	Name         string `json:"name"`
	Canon        Canon  `json:"canon"`
	CanonVersion *int   `json:"canon_version"`
	// LinkTargets: The free addresses of the brand set on the project, the ones read by `GET
	// /projects/{id}/link-targets`.
	LinkTargets []string `json:"link_targets"`
	Archived    bool     `json:"archived"`
	// TrackerCount: How many trackers are still filed under it.
	TrackerCount int    `json:"tracker_count"`
	CreatedAt    string `json:"created_at"`
}

// ProjectEnvelope.
type ProjectEnvelope struct {
	Project Project `json:"project"`
}

// LinkTargets.
type LinkTargets struct {
	// Derived: What is already covered from work done elsewhere.
	Derived []struct {
		URL    string `json:"url"`
		Source string `json:"source"`
	} `json:"derived"`
	// Free: What has been set on the project on top of the derived ones.
	Free []string `json:"free"`
}

// ChecklistCell: A verified cell carries `{state, kind, canon_version, fresh, at, by}`, a
// set-aside one `{state, kind, reason, at, by}`.
type ChecklistCell struct {
	State *string            `json:"state,omitempty"`
	Kind  *ChecklistItemKind `json:"kind,omitempty"`
	// CanonVersion: The canon version whose wording the verification restated.
	CanonVersion *int `json:"canon_version,omitempty"`
	// Fresh: Whether the verification still holds at the current wording.
	Fresh  *bool   `json:"fresh,omitempty"`
	Reason *string `json:"reason,omitempty"`
	At     *string `json:"at,omitempty"`
	By     *string `json:"by,omitempty"`
}

// CustomCheck.
type CustomCheck struct {
	Key           string         `json:"key"`
	Label         string         `json:"label"`
	Scope         ChecklistScope `json:"scope"`
	RestatesCanon bool           `json:"restates_canon"`
	Deleted       bool           `json:"deleted"`
	DeletedAt     *string        `json:"deleted_at"`
	CreatedAt     string         `json:"created_at"`
}

// Checklist.
type Checklist struct {
	// Items: The template of the type, with stable keys such as `title_tag` or `llms_txt`, followed by
	// the checks the customer added of their own.
	Items []string `json:"items"`
	// SiteItems: The items that are site-wide, one cell for the whole site, under the `site` column.
	SiteItems []string `json:"site_items"`
	// Kinds: The kind of each item.
	Kinds map[string]ChecklistItemKind `json:"kinds"`
	// Required: What HOLDS the status: the canon items of the template plus every check of the
	// customer, whatever its kind. Read this list rather than deducing from `kinds`.
	Required []string `json:"required"`
	// Custom: The definitions of the checks of the customer, the ones taken out included.
	Custom []CustomCheck `json:"custom"`
	// State: The flat view of the verified items, per column.
	State map[string][]string `json:"state"`
	// Cells: The detail of each cell, per column then per item.
	Cells map[string]map[string]ChecklistCell `json:"cells"`
	// Progress: What holds at the current wording, over the cells that are not set aside, with the
	// set-aside ones counted apart.
	Progress struct {
		Done      int `json:"done"`
		Total     int `json:"total"`
		Dismissed int `json:"dismissed"`
	} `json:"progress"`
}

// DomainAuthority: The join with the Atlas: what the AIs grant the DOMAIN the page sits on. An AI
// absent from `engines` has not cited the domain lately, and a `source_id` of null says the domain
// is not on the map of this account, which grows as you measure more.
type DomainAuthority struct {
	// Domain: The registrable domain read from the address by the same normalisation as the map;
	// `null` when the address carries none.
	Domain         *string           `json:"domain"`
	SourceID       *string           `json:"source_id"`
	Engines        []EngineAuthority `json:"engines"`
	LastDetectedOn *string           `json:"last_detected_on"`
}

// Surface.
type Surface struct {
	ID        string      `json:"id"`
	ProjectID string      `json:"project_id"`
	Type      SurfaceType `json:"type"`
	URL       string      `json:"url"`
	Label     *string     `json:"label"`
	// Languages: Short language codes. They ARE the columns of the checklist.
	Languages []string `json:"languages"`
	Notes     *string  `json:"notes"`
	// Status: Derived on read from the checklist cells that hold it, the ones listed in
	// `checklist.required`: `aligned` (every required cell not set aside is verified at the current
	// wording), `needs_update` (a verification is missing or stale), `never_aligned` (none exists
	// yet).
	Status string `json:"status"`
	// Alignment: The last journal line.
	Alignment *struct {
		CanonVersion *int    `json:"canon_version,omitempty"`
		AlignedAt    *string `json:"aligned_at,omitempty"`
		Author       *string `json:"author,omitempty"`
	} `json:"alignment"`
	Checklist       Checklist       `json:"checklist"`
	DomainAuthority DomainAuthority `json:"domain_authority"`
	Deleted         bool            `json:"deleted"`
	DeletedAt       *string         `json:"deleted_at"`
	CreatedAt       string          `json:"created_at"`
}

// SurfaceEnvelope.
type SurfaceEnvelope struct {
	Surface Surface `json:"surface"`
}

// SurfaceCheckEnvelope.
type SurfaceCheckEnvelope struct {
	Surface Surface `json:"surface"`
	// Check: The key of the check, which freezes at birth.
	Check string `json:"check"`
}

// DroppedChecklistColumn: A column that left the model after a sheet edit. Its cells stay stored,
// so declaring that language again brings them back.
type DroppedChecklistColumn struct {
	Language  string `json:"language"`
	Verified  int    `json:"verified"`
	Dismissed int    `json:"dismissed"`
}

// ChecklistTick.
type ChecklistTick struct {
	// Item: One of `checklist.items`, the template of the type plus the checks of the customer.
	Item string `json:"item"`
	// Language: One of the columns of `checklist.state`. A site-wide item is one cell for the whole
	// site, so it goes without a language, and a surface with a single column can leave it out.
	Language *string `json:"language,omitempty"`
	// Done: True or omitted verifies the item; false clears the cell.
	Done *bool `json:"done,omitempty"`
	// Dismissed: True sets the item aside, with a `reason` due; false brings it back.
	Dismissed *bool `json:"dismissed,omitempty"`
	// Reason: The short wording of why the item does not apply on this surface.
	Reason *string `json:"reason,omitempty"`
}

// LinkSighting: One link of the page towards an address of the brand.
type LinkSighting struct {
	URL    *string `json:"url,omitempty"`
	Kind   *string `json:"kind,omitempty"`
	Anchor *string `json:"anchor,omitempty"`
	// Rel: The rel tokens of the link, among `nofollow`, `sponsored` and `ugc`.
	Rel           []string `json:"rel,omitempty"`
	HTMLTarget    *string  `json:"html_target,omitempty"`
	Title         *string  `json:"title,omitempty"`
	InMainContent *bool    `json:"in_main_content,omitempty"`
	Nature        *string  `json:"nature,omitempty"`
	FinalURL      *string  `json:"final_url,omitempty"`
	Hops          *int     `json:"hops,omitempty"`
	FinalStatus   *int     `json:"final_status,omitempty"`
	FirstSeen     *string  `json:"first_seen,omitempty"`
	LastSeen      *string  `json:"last_seen,omitempty"`
	ChangedAt     *string  `json:"changed_at,omitempty"`
}

// PageCheck: The latest reading of the page, refreshed by `POST /corroborations/{id}/verify` and
// by the watching cadence.
type PageCheck struct {
	Readability string  `json:"readability"`
	CheckedAt   *string `json:"checked_at"`
	HTTPStatus  *int    `json:"http_status"`
	// Mention: The finding on the passage around the brand: `unchanged`, `changed` (the passage moved,
	// worth re-reading), `figures` (it moved on NUMBERS only, such as a rank or a counter, so
	// `changed_at` stays where it was) or `gone` (the page did not answer).
	Mention struct {
		Finding *string `json:"finding,omitempty"`
		Excerpt *string `json:"excerpt,omitempty"`
		// ExcerptBefore: The passage as it stood BEFORE `changed_at`, so comparing the two texts says what
		// moved without reading the whole page again.
		ExcerptBefore *string `json:"excerpt_before,omitempty"`
		// Extractor: The version of the extraction that produced the excerpt.
		Extractor *int    `json:"extractor,omitempty"`
		ChangedAt *string `json:"changed_at,omitempty"`
	} `json:"mention"`
	// Link: The finding on the links of the page towards the addresses of the brand.
	Link *struct {
		Finding            *string        `json:"finding,omitempty"`
		Changes            []any          `json:"changes,omitempty"`
		Outbound           *int           `json:"outbound,omitempty"`
		Noindex            *bool          `json:"noindex,omitempty"`
		PageNofollow       *bool          `json:"page_nofollow,omitempty"`
		CanonicalElsewhere *string        `json:"canonical_elsewhere,omitempty"`
		Links              []LinkSighting `json:"links,omitempty"`
	} `json:"link"`
}

// Corroboration.
type Corroboration struct {
	ID        string `json:"id"`
	ProjectID string `json:"project_id"`
	// URL: The exact page.
	URL string `json:"url"`
	// Domain: The registrable domain the page sits on, derived from the address by the same normalizer
	// as the Atlas. Correcting the `url` always recomputes it.
	Domain string  `json:"domain"`
	Label  *string `json:"label"`
	Notes  *string `json:"notes"`
	// PublishedOn: The day the page was PUBLISHED, distinct from `created_at`, the day it was
	// recorded. It is the publication date that means something against the citation curves.
	PublishedOn    *string           `json:"published_on"`
	Author         *string           `json:"author"`
	RequestChannel RequestChannel    `json:"request_channel"`
	Monitoring     MonitoringCadence `json:"monitoring"`
	// MonitoringPaused: True while the passes wait on the balance, the cadence kept: a top-up resumes
	// them as they were.
	MonitoringPaused bool      `json:"monitoring_paused"`
	Archived         bool      `json:"archived"`
	PageCheck        PageCheck `json:"page_check"`
	CreatedAt        string    `json:"created_at"`
}

// CorroborationEnvelope.
type CorroborationEnvelope struct {
	Corroboration Corroboration `json:"corroboration"`
}

// CorroborationCandidate.
type CorroborationCandidate struct {
	URL     string  `json:"url"`
	Domain  string  `json:"domain"`
	Excerpt *string `json:"excerpt"`
	// MatchedBy: The strength of the proof: `website` means the full domain of the brand appears in
	// the excerpt, which is near proof; `name` means only the name did, so read the page before
	// recording it.
	MatchedBy   string   `json:"matched_by"`
	Engines     []Engine `json:"engines"`
	SeenOn      string   `json:"seen_on"`
	PublishedOn *string  `json:"published_on"`
	// Suggested: The registry the filing is proposed in: `surface` when the host is a known profile
	// place, `ask` when the address looks like a listing on a place outside that catalogue, so it can
	// be either side, and `corroboration` otherwise. On an `ask`, the test that settles it is the
	// criterion itself: if they change that page, does the change stay?
	Suggested string `json:"suggested"`
	// PageCheck: Present when the page was read.
	PageCheck *struct {
		Result    *string `json:"result,omitempty"`
		Excerpt   *string `json:"excerpt,omitempty"`
		CheckedAt *string `json:"checked_at,omitempty"`
	} `json:"page_check,omitempty"`
}

// LogbookItem: One move of the timeline. `source` says where it comes from and `kind` what it is;
// the keys below the first four depend on the kind.
type LogbookItem struct {
	Source string `json:"source"`
	Kind   string `json:"kind"`
	// OccurredAt: The date of the action. On a `corroboration` item it is the PUBLICATION date when it
	// is known, and the recording date otherwise, `published_on` sitting right next to it so you can
	// tell which one you are reading.
	OccurredAt string  `json:"occurred_at"`
	Author     *string `json:"author"`
	// ID: Manual entries only.
	ID       *string          `json:"id,omitempty"`
	Category *LogbookCategory `json:"category,omitempty"`
	// Label: Manual entries only.
	Label *string `json:"label,omitempty"`
	Notes *string `json:"notes,omitempty"`
	// RecordedAt: The day the entry was recorded.
	RecordedAt *string `json:"recorded_at,omitempty"`
	QuestID    *string `json:"quest_id,omitempty"`
	// Quest: The title of the quest the action moves forward.
	Quest *string `json:"quest,omitempty"`
	// DeletedAt: The day the entry left the logbook.
	DeletedAt    *string `json:"deleted_at,omitempty"`
	CanonVersion *int    `json:"canon_version,omitempty"`
	// Changed: The canon keys that revision touched: the number says the registry has work waiting,
	// `changed` says what the work is about. Version 1 lists everything it posted.
	Changed         []string `json:"changed,omitempty"`
	SurfaceID       *string  `json:"surface_id,omitempty"`
	Surface         *string  `json:"surface,omitempty"`
	CorroborationID *string  `json:"corroboration_id,omitempty"`
	Corroboration   *string  `json:"corroboration,omitempty"`
	URL             *string  `json:"url,omitempty"`
	Domain          *string  `json:"domain,omitempty"`
	PublishedOn     *string  `json:"published_on,omitempty"`
	Archived        *bool    `json:"archived,omitempty"`
}

// LogbookEntryEnvelope.
type LogbookEntryEnvelope struct {
	Entry LogbookItem `json:"entry"`
	// Restored: Present on a creation whose twin was an entry that had been taken out: it came back
	// rather than being written a second time.
	Restored *bool `json:"restored,omitempty"`
}

// Quest.
type Quest struct {
	ID        string `json:"id"`
	ProjectID string `json:"project_id"`
	// Project: The name of the project.
	Project   string      `json:"project"`
	Title     string      `json:"title"`
	Notes     *string     `json:"notes"`
	Status    QuestStatus `json:"status"`
	Author    *string     `json:"author"`
	CreatedAt string      `json:"created_at"`
	ClosedAt  *string     `json:"closed_at"`
	// JournalEntries: How many actions were recorded against this quest.
	JournalEntries int     `json:"journal_entries"`
	LastEntryAt    *string `json:"last_entry_at"`
}

// QuestEnvelope.
type QuestEnvelope struct {
	Quest Quest `json:"quest"`
}

// QuestPending: The work the measurement itself is holding for review, composed on every read from
// the product's own registries, so it empties on its own as the moves are made.
type QuestPending struct {
	// SurfacesToAlign: The surfaces whose canon moved since they were last marked aligned.
	SurfacesToAlign []struct {
		ProjectID *string `json:"project_id,omitempty"`
		Project   *string `json:"project,omitempty"`
		SurfaceID *string `json:"surface_id,omitempty"`
		Surface   *string `json:"surface,omitempty"`
		URL       *string `json:"url,omitempty"`
	} `json:"surfaces_to_align"`
	// CorroborationsToRefresh: The corroborations recorded or published BEFORE the current canon
	// version whose request channel is not `none`, oldest first. A suggested move, never a status.
	CorroborationsToRefresh []struct {
		ProjectID       *string         `json:"project_id,omitempty"`
		Project         *string         `json:"project,omitempty"`
		CorroborationID *string         `json:"corroboration_id,omitempty"`
		Corroboration   *string         `json:"corroboration,omitempty"`
		URL             *string         `json:"url,omitempty"`
		PublishedOn     *string         `json:"published_on,omitempty"`
		RequestChannel  *RequestChannel `json:"request_channel,omitempty"`
	} `json:"corroborations_to_refresh"`
	// CorroborationsToReread: The lines whose last reading found the text moved, the link gone, or the
	// page silent.
	CorroborationsToReread []struct {
		ProjectID       *string `json:"project_id,omitempty"`
		Project         *string `json:"project,omitempty"`
		CorroborationID *string `json:"corroboration_id,omitempty"`
		Corroboration   *string `json:"corroboration,omitempty"`
		URL             *string `json:"url,omitempty"`
		MentionFinding  *string `json:"mention_finding,omitempty"`
		LinkFinding     *string `json:"link_finding,omitempty"`
		CheckedAt       *string `json:"checked_at,omitempty"`
	} `json:"corroborations_to_reread"`
	// KeywordDiscoveries: The trackers with suggestions waiting; read them with `GET
	// /trackers/{id}/discoveries`.
	KeywordDiscoveries []struct {
		TrackerID *string `json:"tracker_id,omitempty"`
		Tracker   *string `json:"tracker,omitempty"`
		ProjectID *string `json:"project_id,omitempty"`
		Project   *string `json:"project,omitempty"`
		Count     *int    `json:"count,omitempty"`
	} `json:"keyword_discoveries"`
	// CorroborationCandidates: The same entries as `GET /projects/{id}/corroboration-candidates`. They
	// are computed per project, so the key comes with the project-scoped read.
	CorroborationCandidates []CorroborationCandidate `json:"corroboration_candidates,omitempty"`
}

// CompetitorScan.
type CompetitorScan struct {
	ID              string  `json:"id"`
	ProjectID       string  `json:"project_id"`
	Project         string  `json:"project"`
	Title           string  `json:"title"`
	Engine          Engine  `json:"engine"`
	Language        string  `json:"language"`
	Country         *string `json:"country"`
	Category        *string `json:"category"`
	Usage           *string `json:"usage"`
	Status          string  `json:"status"`
	RescanCadence   *string `json:"rescan_cadence"`
	ChecksCompleted int     `json:"checks_completed"`
	// EstimatedCostMinor: What arming the scan spends, in minor units of the wallet currency.
	EstimatedCostMinor int `json:"estimated_cost_minor"`
	Subjects           []struct {
		Name    *string `json:"name,omitempty"`
		Website *string `json:"website,omitempty"`
		Domain  *string `json:"domain,omitempty"`
	} `json:"subjects"`
	Questions []struct {
		ID       *string             `json:"id,omitempty"`
		Subject  *string             `json:"subject,omitempty"`
		Family   *string             `json:"family,omitempty"`
		Template *CompetitorTemplate `json:"template,omitempty"`
		Text     *string             `json:"text,omitempty"`
	} `json:"questions"`
	CreatedAt  string  `json:"created_at"`
	LaunchedAt *string `json:"launched_at"`
	Author     *string `json:"author"`
}

// CompetitorScanEnvelope.
type CompetitorScanEnvelope struct {
	CompetitorScan CompetitorScan `json:"competitor_scan"`
}

// CompetitorPlacePage.
type CompetitorPlacePage struct {
	URL          *string `json:"url,omitempty"`
	Cited        *int    `json:"cited,omitempty"`
	Read         *int    `json:"read,omitempty"`
	BestPosition *int    `json:"best_position,omitempty"`
	SeenInChecks *int    `json:"seen_in_checks,omitempty"`
	FirstSeenOn  *string `json:"first_seen_on,omitempty"`
	LastSeenOn   *string `json:"last_seen_on,omitempty"`
}

// CompetitorScanReport.
type CompetitorScanReport struct {
	Checks             int     `json:"checks"`
	MeasuredFrom       *string `json:"measured_from"`
	MeasuredTo         *string `json:"measured_to"`
	AnswersCollected   int     `json:"answers_collected"`
	AnswersWithSources int     `json:"answers_with_sources"`
	// Places: The domains the engine cited while answering about the basket, ranked by how many of it
	// each place covers.
	Places []struct {
		Domain *string     `json:"domain,omitempty"`
		Reach  *PlaceReach `json:"reach,omitempty"`
		// Subjects: How many of the basket are corroborated there.
		Subjects     *int     `json:"subjects,omitempty"`
		SubjectNames []string `json:"subject_names,omitempty"`
		AIAuthority  *int     `json:"ai_authority,omitempty"`
		SourceID     *string  `json:"source_id,omitempty"`
		Citations    *int     `json:"citations,omitempty"`
		Reads        *int     `json:"reads,omitempty"`
		BestPosition *int     `json:"best_position,omitempty"`
		// SeenInChecks: How many checks brought the place back. The list accumulates over every check,
		// deduplicated by URL.
		SeenInChecks *int    `json:"seen_in_checks,omitempty"`
		FirstSeenOn  *string `json:"first_seen_on,omitempty"`
		LastSeenOn   *string `json:"last_seen_on,omitempty"`
		// ClientPresent: Whether the account already recorded a corroboration there.
		ClientPresent *bool                 `json:"client_present,omitempty"`
		ClientOwned   *bool                 `json:"client_owned,omitempty"`
		Pages         []CompetitorPlacePage `json:"pages,omitempty"`
	} `json:"places"`
	// Controlled: What each company publishes on its own site.
	Controlled []struct {
		Subject   *string               `json:"subject,omitempty"`
		Domain    *string               `json:"domain,omitempty"`
		PageCount *int                  `json:"page_count,omitempty"`
		Citations *int                  `json:"citations,omitempty"`
		Pages     []CompetitorPlacePage `json:"pages,omitempty"`
	} `json:"controlled"`
	// Rivals: The competitive set the engine names.
	Rivals []struct {
		Domain       *string  `json:"domain,omitempty"`
		Subjects     *int     `json:"subjects,omitempty"`
		SubjectNames []string `json:"subject_names,omitempty"`
	} `json:"rivals"`
}

// Source.
type Source struct {
	ID string `json:"id"`
	// Domain: The registrable domain, so a hosting platform counts as one source rather than one per
	// author.
	Domain string `json:"domain"`
	// Engines: Which engines cite this source, and what it weighs on each.
	Engines        []EngineAuthority `json:"engines"`
	LastDetectedOn string            `json:"last_detected_on"`
}

// SourceChannels.
type SourceChannels struct {
	Source struct {
		ID     *string `json:"id,omitempty"`
		Domain *string `json:"domain,omitempty"`
	} `json:"source"`
	Channels []struct {
		Name *string `json:"name,omitempty"`
		URL  *string `json:"url,omitempty"`
		// Questions: How many of your questions the channel came back on. It is what orders the list.
		Questions   *int    `json:"questions,omitempty"`
		Videos      *int    `json:"videos,omitempty"`
		Citations   *int    `json:"citations,omitempty"`
		Surveys     *int    `json:"surveys,omitempty"`
		FirstSeenOn *string `json:"first_seen_on,omitempty"`
		LastSeenOn  *string `json:"last_seen_on,omitempty"`
		// YouAreThere: Read from the corroborations this account recorded on that channel or on one of its
		// videos.
		YouAreThere *bool `json:"you_are_there,omitempty"`
		VideoList   []struct {
			URL *string `json:"url,omitempty"`
			// Questions: The text of your own questions that surfaced this video.
			Questions   []string `json:"questions,omitempty"`
			Citations   *int     `json:"citations,omitempty"`
			Surveys     *int     `json:"surveys,omitempty"`
			FirstSeenOn *string  `json:"first_seen_on,omitempty"`
			LastSeenOn  *string  `json:"last_seen_on,omitempty"`
		} `json:"video_list,omitempty"`
	} `json:"channels"`
	// Videos: The distinct videos cited on your questions, which is what the list is drawn from.
	Videos int `json:"videos"`
	// Named: Those whose channel is established.
	Named int `json:"named"`
	// Unnamed: Those the world does not name.
	Unnamed int `json:"unnamed"`
	// Pending: Those still to be established.
	Pending   int `json:"pending"`
	Citations int `json:"citations"`
}

// Account.
type Account struct {
	// Name: The legal name of the account, the one printed on its invoices.
	Name *string `json:"name"`
	// BillingCountry: An ISO 3166-1 alpha-2 code. It decides the tax treatment of the next invoices,
	// so it is the country of the entity being billed.
	BillingCountry *string `json:"billing_country"`
	// BillingAddress: The postal address, one string per line.
	BillingAddress   []string `json:"billing_address"`
	IntraEuVatNumber *string  `json:"intra_eu_vat_number"`
	// Language: The language we write to this account in, for emails and for the hosted payment page
	// of a top-up.
	Language string `json:"language"`
	// Timezone: The time zone the hours of the account are shown in, as an IANA identifier.
	Timezone string `json:"timezone"`
	// Member: Who the language and the time zone belong to: the person a one-click connection acts
	// for, or the oldest active owner of the account.
	Member *struct {
		Email *string `json:"email,omitempty"`
		Name  *string `json:"name,omitempty"`
		Role  *string `json:"role,omitempty"`
	} `json:"member"`
	CreatedAt string `json:"created_at"`
}

// Credits.
type Credits struct {
	// Currency: The wallet currency of the account.
	Currency string `json:"currency"`
	// BalanceMinor: The gross balance.
	BalanceMinor int `json:"balance_minor"`
	// AvailableMinor: What the account can spend now, net of reservations.
	AvailableMinor int `json:"available_minor"`
	HeldMinor      int `json:"held_minor"`
	// Holds: Credits reserved by surveys in progress. A reservation is captured when its survey
	// completes, or released.
	Holds []struct {
		AmountMinor *int    `json:"amount_minor,omitempty"`
		Reason      *string `json:"reason,omitempty"`
		CreatedAt   *string `json:"created_at,omitempty"`
	} `json:"holds"`
	// ExpiresAt: Always null: Epovest credits never expire. Kept so an integration that reads it goes
	// on reading it.
	ExpiresAt any `json:"expires_at"`
	// MinTopupMinor: The floor a top-up has to clear.
	MinTopupMinor int `json:"min_topup_minor"`
	// MonthlyEstimateMinor: What the account has set up to consume in a month: its trackers in draft,
	// running or out of credit, plus the corroborations it monitors. `0` when nothing is set up yet.
	MonthlyEstimateMinor int `json:"monthly_estimate_minor"`
	// SuggestedTopups: Three amounts derived from that pace, worth one, three and six months of it,
	// rounded and never under the floor. Take one of these when the person leaves the amount to you.
	SuggestedTopups []struct {
		AmountMinor *int `json:"amount_minor,omitempty"`
		// Amount: The same amount in major units.
		Amount *string `json:"amount,omitempty"`
		// CoversMonths: The runway it buys.
		CoversMonths *int `json:"covers_months,omitempty"`
	} `json:"suggested_topups"`
}

// SpendLine.
type SpendLine struct {
	Category    *SpendCategory `json:"category,omitempty"`
	AmountMinor *int           `json:"amount_minor,omitempty"`
	Count       *int           `json:"count,omitempty"`
}

// ProjectSpend.
type ProjectSpend struct {
	// ProjectID: Null for the trackers filed under no project.
	ProjectID  *string     `json:"project_id,omitempty"`
	Name       *string     `json:"name,omitempty"`
	Archived   *bool       `json:"archived,omitempty"`
	SpentMinor *int        `json:"spent_minor,omitempty"`
	Lines      []SpendLine `json:"lines,omitempty"`
}

// TrackerSpend.
type TrackerSpend struct {
	// TrackerID: The current version of the chain, so it goes straight into `GET
	// /trackers/{id}/scores`.
	TrackerID *string `json:"tracker_id,omitempty"`
	Name      *string `json:"name,omitempty"`
	ProjectID *string `json:"project_id,omitempty"`
	// Listed: False for a tracker that is no longer in the account list; its spend still counts in the
	// total.
	Listed      *bool `json:"listed,omitempty"`
	SpentMinor  *int  `json:"spent_minor,omitempty"`
	SurveyCount *int  `json:"survey_count,omitempty"`
}

// Usage.
type Usage struct {
	Currency string `json:"currency"`
	// Month: The month asked for, as `YYYY-MM`.
	Month *string `json:"month"`
	// Period: The first and last check debit counted, so quote it alongside the amount.
	Period struct {
		From *string `json:"from,omitempty"`
		To   *string `json:"to,omitempty"`
	} `json:"period"`
	// ThisMonthForecast: The month in progress: `total_minor` is `spent_minor` (already debited) plus
	// `remaining_minor` (what the active trackers and monitored corroborations will still run before
	// month end, counted as real occurrences and recomputed from their configuration). A forecast:
	// report it as one.
	ThisMonthForecast struct {
		Month                   *string     `json:"month,omitempty"`
		TotalMinor              *int        `json:"total_minor,omitempty"`
		SpentMinor              *int        `json:"spent_minor,omitempty"`
		RemainingMinor          *int        `json:"remaining_minor,omitempty"`
		Lines                   []SpendLine `json:"lines,omitempty"`
		ActiveTrackers          *int        `json:"active_trackers,omitempty"`
		MonitoredCorroborations *int        `json:"monitored_corroborations,omitempty"`
	} `json:"this_month_forecast"`
	// TotalSpentMinor: The check spend of the period, matching the sum of both breakdowns.
	TotalSpentMinor int            `json:"total_spent_minor"`
	ByCategory      []SpendLine    `json:"by_category"`
	ByProject       []ProjectSpend `json:"by_project"`
	// ByTracker: The spend of each tracker over the period, biggest spender first.
	ByTracker []TrackerSpend `json:"by_tracker"`
	// ByMonth: Per month, newest first, up to twelve.
	ByMonth []struct {
		Month      *string        `json:"month,omitempty"`
		SpentMinor *int           `json:"spent_minor,omitempty"`
		ByCategory []SpendLine    `json:"by_category,omitempty"`
		ByProject  []ProjectSpend `json:"by_project,omitempty"`
		ByTracker  []TrackerSpend `json:"by_tracker,omitempty"`
	} `json:"by_month"`
	// MonthsTotal: How many months have spend, so you can tell whether twelve covered everything.
	MonthsTotal int `json:"months_total"`
	// Entries: The ledger itself, newest first.
	Entries []struct {
		Kind     *string        `json:"kind,omitempty"`
		Category *SpendCategory `json:"category,omitempty"`
		// AmountMinor: Signed.
		AmountMinor       *int    `json:"amount_minor,omitempty"`
		BalanceAfterMinor *int    `json:"balance_after_minor,omitempty"`
		Reason            *string `json:"reason,omitempty"`
		TrackerName       *string `json:"tracker_name,omitempty"`
		PeriodStart       *string `json:"period_start,omitempty"`
		// OnDemand: Where a check debit came from: true when the check was asked for on the tracker, false
		// when the cadence ran it, null on an entry that is not a check debit. The two are worth
		// separating in a spend report: one is a decision, the other the schedule.
		OnDemand  *bool   `json:"on_demand,omitempty"`
		InvoiceID *string `json:"invoice_id,omitempty"`
		// CreatedAt: The instant the entry was posted, in RFC 3339 with the UTC offset, to the second and
		// carrying the fraction the ledger recorded: it is the time that tells entries apart and orders
		// them.
		CreatedAt *string `json:"created_at,omitempty"`
	} `json:"entries"`
	Pagination Pagination `json:"pagination"`
}

// SupportThread: A thread of the account with the support team. Threads are shared with the
// members of the account, who see them in the app.
type SupportThread struct {
	ID      *string `json:"id,omitempty"`
	Subject *string `json:"subject,omitempty"`
	Status  *string `json:"status,omitempty"`
	// Messages: The messages of the thread, in chronological order, answers of the support team
	// included.
	Messages []map[string]any `json:"messages,omitempty"`
}
