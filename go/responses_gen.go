// FICHIER GENERE, ne pas editer : `go run .` dans scripts/generate le reecrit depuis
// docs/openapi.yaml, la description de l'API que ce SDK parle.

package epovest

// GetAccountSettingsResponse: what GetAccountSettings answers.
type GetAccountSettingsResponse struct {
	Account Account `json:"account"`
}

// UpdateAccountSettingsResponse: what UpdateAccountSettings answers.
type UpdateAccountSettingsResponse struct {
	Account Account `json:"account"`
}

// ListCompetitorScansResponse: what ListCompetitorScans answers.
type ListCompetitorScansResponse struct {
	CompetitorScans []CompetitorScan `json:"competitor_scans"`
}

// CreateCompetitorScanResponse: what CreateCompetitorScan answers.
type CreateCompetitorScanResponse CompetitorScanEnvelope

// GetCompetitorScanResponse: what GetCompetitorScan answers.
type GetCompetitorScanResponse struct {
	CompetitorScan CompetitorScan        `json:"competitor_scan"`
	Report         *CompetitorScanReport `json:"report"`
}

// UpdateCompetitorScanResponse: what UpdateCompetitorScan answers.
type UpdateCompetitorScanResponse CompetitorScanEnvelope

// StartCompetitorScanResponse: what StartCompetitorScan answers.
type StartCompetitorScanResponse CompetitorScanEnvelope

// UpdateCorroborationResponse: what UpdateCorroboration answers.
type UpdateCorroborationResponse CorroborationEnvelope

// ArchiveCorroborationResponse: what ArchiveCorroboration answers.
type ArchiveCorroborationResponse CorroborationEnvelope

// ConvertCorroborationToSurfaceResponse: what ConvertCorroborationToSurface answers.
type ConvertCorroborationToSurfaceResponse SurfaceEnvelope

// VerifyCorroborationResponse: what VerifyCorroboration answers.
type VerifyCorroborationResponse CorroborationEnvelope

// GetCreditsResponse: what GetCredits answers.
type GetCreditsResponse Credits

// TopupCreditsResponse: what TopupCredits answers.
type TopupCreditsResponse struct {
	PaymentURL string `json:"payment_url"`
	// Amount: The amount in major units.
	Amount      string `json:"amount"`
	AmountMinor int    `json:"amount_minor"`
	// Currency: The wallet currency, upper case.
	Currency string `json:"currency"`
}

// UpdateLogbookEntryResponse: what UpdateLogbookEntry answers.
type UpdateLogbookEntryResponse LogbookEntryEnvelope

// DeleteLogbookEntryResponse: what DeleteLogbookEntry answers.
type DeleteLogbookEntryResponse struct {
	Deleted bool `json:"deleted"`
}

// RestoreLogbookEntryResponse: what RestoreLogbookEntry answers.
type RestoreLogbookEntryResponse LogbookEntryEnvelope

// ListProjectsResponse: what ListProjects answers.
type ListProjectsResponse struct {
	Projects []Project `json:"projects"`
}

// CreateProjectResponse: what CreateProject answers.
type CreateProjectResponse ProjectEnvelope

// RenameProjectResponse: what RenameProject answers.
type RenameProjectResponse ProjectEnvelope

// ArchiveProjectResponse: what ArchiveProject answers.
type ArchiveProjectResponse ProjectEnvelope

// GetCanonResponse: what GetCanon answers.
type GetCanonResponse struct {
	ProjectID string `json:"project_id"`
	Project   string `json:"project"`
	Canon     Canon  `json:"canon"`
	// CanonVersion: The number of the current version, null when the canon was never posted.
	CanonVersion *int           `json:"canon_version"`
	History      []CanonVersion `json:"history"`
}

// UpdateProjectCanonResponse: what UpdateProjectCanon answers.
type UpdateProjectCanonResponse struct {
	Project        Project `json:"project"`
	VersionCreated bool    `json:"version_created"`
}

// ListCorroborationCandidatesResponse: what ListCorroborationCandidates answers.
type ListCorroborationCandidatesResponse struct {
	Candidates []CorroborationCandidate `json:"candidates"`
	// Dismissed: The addresses refused so far, in lowercase and without a trailing slash.
	Dismissed      []string `json:"dismissed"`
	SurveysScanned int      `json:"surveys_scanned"`
}

// DismissCorroborationCandidateResponse: what DismissCorroborationCandidate answers.
type DismissCorroborationCandidateResponse struct {
	Dismissed *string `json:"dismissed,omitempty"`
	Restored  *string `json:"restored,omitempty"`
}

// ListCorroborationsResponse: what ListCorroborations answers.
type ListCorroborationsResponse struct {
	Corroborations []Corroboration `json:"corroborations"`
}

// CreateCorroborationResponse: what CreateCorroboration answers.
type CreateCorroborationResponse CorroborationEnvelope

// SetRegistryMonitoringResponse: what SetRegistryMonitoring answers.
type SetRegistryMonitoringResponse struct {
	Monitoring MonitoringCadence `json:"monitoring"`
	// Corroborations: How many lines of the registry the move covered.
	Corroborations int `json:"corroborations"`
}

// GetLinkTargetsResponse: what GetLinkTargets answers.
type GetLinkTargetsResponse LinkTargets

// SetLinkTargetsResponse: what SetLinkTargets answers.
type SetLinkTargetsResponse LinkTargets

// GetLogbookResponse: what GetLogbook answers.
type GetLogbookResponse struct {
	Logbook []LogbookItem `json:"logbook"`
}

// CreateLogbookEntryResponse: what CreateLogbookEntry answers.
type CreateLogbookEntryResponse LogbookEntryEnvelope

// ListSurfacesResponse: what ListSurfaces answers.
type ListSurfacesResponse struct {
	Surfaces []Surface `json:"surfaces"`
}

// CreateSurfaceResponse: what CreateSurface answers.
type CreateSurfaceResponse SurfaceEnvelope

// ListQuestsResponse: what ListQuests answers.
type ListQuestsResponse struct {
	Quests  []Quest       `json:"quests"`
	Pending *QuestPending `json:"pending,omitempty"`
}

// CreateQuestResponse: what CreateQuest answers.
type CreateQuestResponse QuestEnvelope

// UpdateQuestResponse: what UpdateQuest answers.
type UpdateQuestResponse QuestEnvelope

// CompleteQuestResponse: what CompleteQuest answers.
type CompleteQuestResponse QuestEnvelope

// DismissQuestResponse: what DismissQuest answers.
type DismissQuestResponse QuestEnvelope

// ReopenQuestResponse: what ReopenQuest answers.
type ReopenQuestResponse QuestEnvelope

// ListSourcesResponse: what ListSources answers.
type ListSourcesResponse struct {
	Sources    []Source   `json:"sources"`
	Pagination Pagination `json:"pagination"`
}

// GetSourceResponse: what GetSource answers.
type GetSourceResponse struct {
	Source Source `json:"source"`
}

// ListSourceChannelsResponse: what ListSourceChannels answers.
type ListSourceChannelsResponse SourceChannels

// ContactSupportResponse: what ContactSupport answers.
type ContactSupportResponse struct {
	Sent     bool    `json:"sent"`
	ThreadID *string `json:"thread_id"`
}

// ListSupportThreadsResponse: what ListSupportThreads answers.
type ListSupportThreadsResponse struct {
	Threads []SupportThread `json:"threads"`
}

// GetSupportThreadResponse: what GetSupportThread answers.
type GetSupportThreadResponse struct {
	Thread SupportThread `json:"thread"`
}

// UpdateSurfaceResponse: what UpdateSurface answers.
type UpdateSurfaceResponse struct {
	Surface                 Surface                  `json:"surface"`
	DroppedChecklistColumns []DroppedChecklistColumn `json:"dropped_checklist_columns"`
}

// DeleteSurfaceResponse: what DeleteSurface answers.
type DeleteSurfaceResponse SurfaceEnvelope

// TickSurfaceChecklistResponse: what TickSurfaceChecklist answers.
type TickSurfaceChecklistResponse SurfaceEnvelope

// AddSurfaceCheckResponse: what AddSurfaceCheck answers.
type AddSurfaceCheckResponse SurfaceCheckEnvelope

// UpdateSurfaceCheckResponse: what UpdateSurfaceCheck answers.
type UpdateSurfaceCheckResponse SurfaceEnvelope

// DeleteSurfaceCheckResponse: what DeleteSurfaceCheck answers.
type DeleteSurfaceCheckResponse SurfaceEnvelope

// RestoreSurfaceCheckResponse: what RestoreSurfaceCheck answers.
type RestoreSurfaceCheckResponse SurfaceEnvelope

// ConvertSurfaceToCorroborationResponse: what ConvertSurfaceToCorroboration answers.
type ConvertSurfaceToCorroborationResponse CorroborationEnvelope

// RestoreSurfaceResponse: what RestoreSurface answers.
type RestoreSurfaceResponse SurfaceEnvelope

// ListTrackersResponse: what ListTrackers answers.
type ListTrackersResponse struct {
	Trackers []Tracker `json:"trackers"`
}

// CreateTrackerResponse: what CreateTracker answers.
type CreateTrackerResponse struct {
	Tracker Tracker `json:"tracker"`
}

// GetTrackerResponse: what GetTracker answers.
type GetTrackerResponse struct {
	Tracker Tracker `json:"tracker"`
}

// UpdateTrackerResponse: what UpdateTracker answers.
type UpdateTrackerResponse struct {
	Tracker Tracker `json:"tracker"`
	// VersionCreated: True when the edit recorded a new tracker version, which carries a new id.
	VersionCreated bool `json:"version_created"`
}

// ArchiveTrackerResponse: what ArchiveTracker answers.
type ArchiveTrackerResponse struct {
	Tracker Tracker `json:"tracker"`
}

// ListKeywordDiscoveriesResponse: what ListKeywordDiscoveries answers.
type ListKeywordDiscoveriesResponse struct {
	Discoveries []KeywordDiscovery `json:"discoveries"`
	Dismissed   []string           `json:"dismissed"`
}

// AcceptKeywordDiscoveryResponse: what AcceptKeywordDiscovery answers.
type AcceptKeywordDiscoveryResponse struct {
	// Keyword: Present when `domain` was sent.
	Keyword *string `json:"keyword,omitempty"`
	// Keywords: Present when `domains` was sent.
	Keywords []string `json:"keywords,omitempty"`
	Tracker  Tracker  `json:"tracker"`
}

// DismissKeywordDiscoveryResponse: what DismissKeywordDiscovery answers.
type DismissKeywordDiscoveryResponse struct {
	Dismissed any `json:"dismissed"`
}

// RestoreKeywordDiscoveryResponse: what RestoreKeywordDiscovery answers.
type RestoreKeywordDiscoveryResponse struct {
	Restored any `json:"restored"`
}

// PauseTrackerResponse: what PauseTracker answers.
type PauseTrackerResponse struct {
	Tracker Tracker `json:"tracker"`
}

// GetResponsesResponse: what GetResponses answers.
type GetResponsesResponse struct {
	Responses  []EngineResponse `json:"responses"`
	Pagination Pagination       `json:"pagination"`
}

// GetResultsResponse: what GetResults answers.
type GetResultsResponse struct {
	Scores []Score `json:"scores"`
}

// StartTrackerResponse: what StartTracker answers.
type StartTrackerResponse struct {
	Tracker Tracker `json:"tracker"`
}

// SurveyNowResponse: what SurveyNow answers.
type SurveyNowResponse struct {
	Survey Survey `json:"survey"`
}

// ListSurveysResponse: what ListSurveys answers.
type ListSurveysResponse struct {
	Surveys []Survey `json:"surveys"`
}

// GetUsageResponse: what GetUsage answers.
type GetUsageResponse Usage
