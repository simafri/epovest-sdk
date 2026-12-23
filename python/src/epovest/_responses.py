"""GENERATED FILE, do not edit: ``python scripts/generate.py`` rewrites it from
`docs/openapi.yaml`, the description of the API this SDK speaks.
"""

from __future__ import annotations

from typing import Any, Literal, NotRequired, TypeAlias, TypedDict

from ._models import (
    Account,
    AnalystType,
    ArchiveState,
    Canon,
    CanonFields,
    CanonVersion,
    Checklist,
    ChecklistCell,
    ChecklistItemKind,
    ChecklistScope,
    ChecklistTick,
    CompetitorPlacePage,
    CompetitorScan,
    CompetitorScanEnvelope,
    CompetitorScanReport,
    CompetitorTemplate,
    Corroboration,
    CorroborationCandidate,
    CorroborationEnvelope,
    Credits,
    CustomCheck,
    DomainAuthority,
    DomainOrDomains,
    DroppedChecklistColumn,
    Engine,
    EngineAuthority,
    EngineResponse,
    Error,
    Keyword,
    KeywordDiscovery,
    LinkSighting,
    LinkTargets,
    LogbookCategory,
    LogbookEntryEnvelope,
    LogbookItem,
    MentionSentiment,
    MonitoringCadence,
    PageCheck,
    Pagination,
    PauseReason,
    PlaceReach,
    Project,
    ProjectEnvelope,
    ProjectRef,
    ProjectSpend,
    Quest,
    QuestEnvelope,
    QuestPending,
    QuestStatus,
    RequestChannel,
    ResponseMention,
    ResponseSource,
    Score,
    Source,
    SourceChannels,
    SpendCategory,
    SpendLine,
    SupportMessageKind,
    SupportThread,
    Surface,
    SurfaceCheckEnvelope,
    SurfaceEnvelope,
    SurfaceType,
    Survey,
    SurveyFrequency,
    SurveyResolution,
    SurveyStatus,
    Tracker,
    TrackerCreate,
    TrackerSpend,
    TrackerStatus,
    TrackerUpdate,
    Usage,
)


class ListTrackersResponse(TypedDict):
    trackers: list[Tracker]


class CreateTrackerResponse(TypedDict):
    tracker: Tracker


class GetTrackerResponse(TypedDict):
    tracker: Tracker


class UpdateTrackerResponse(TypedDict):
    tracker: Tracker
    version_created: bool


class StartTrackerResponse(TypedDict):
    tracker: Tracker


class SurveyNowResponse(TypedDict):
    survey: Survey


class PauseTrackerResponse(TypedDict):
    tracker: Tracker


class ArchiveTrackerResponse(TypedDict):
    tracker: Tracker


class ListSurveysResponse(TypedDict):
    surveys: list[Survey]


class GetResultsResponse(TypedDict):
    scores: list[Score]


class GetResponsesResponse(TypedDict):
    responses: list[EngineResponse]
    pagination: Pagination


class ListKeywordDiscoveriesResponse(TypedDict):
    discoveries: list[KeywordDiscovery]
    dismissed: list[str]


class AcceptKeywordDiscoveryResponse(TypedDict):
    keyword: NotRequired[str]
    keywords: NotRequired[list[str]]
    tracker: Tracker


class DismissKeywordDiscoveryResponse(TypedDict):
    dismissed: str | list[str]


class RestoreKeywordDiscoveryResponse(TypedDict):
    restored: str | list[str]


class ListProjectsResponse(TypedDict):
    projects: list[Project]


CreateProjectResponse: TypeAlias = ProjectEnvelope

RenameProjectResponse: TypeAlias = ProjectEnvelope


class GetCanonResponse(TypedDict):
    project_id: str
    project: str
    canon: Canon
    canon_version: int | None
    history: list[CanonVersion]


class UpdateProjectCanonResponse(TypedDict):
    project: Project
    version_created: bool


ArchiveProjectResponse: TypeAlias = ProjectEnvelope

GetLinkTargetsResponse: TypeAlias = LinkTargets

SetLinkTargetsResponse: TypeAlias = LinkTargets


class ListSurfacesResponse(TypedDict):
    surfaces: list[Surface]


CreateSurfaceResponse: TypeAlias = SurfaceEnvelope


class UpdateSurfaceResponse(TypedDict):
    surface: Surface
    dropped_checklist_columns: list[DroppedChecklistColumn]


DeleteSurfaceResponse: TypeAlias = SurfaceEnvelope

RestoreSurfaceResponse: TypeAlias = SurfaceEnvelope

TickSurfaceChecklistResponse: TypeAlias = SurfaceEnvelope

AddSurfaceCheckResponse: TypeAlias = SurfaceCheckEnvelope

UpdateSurfaceCheckResponse: TypeAlias = SurfaceEnvelope

DeleteSurfaceCheckResponse: TypeAlias = SurfaceEnvelope

RestoreSurfaceCheckResponse: TypeAlias = SurfaceEnvelope

ConvertSurfaceToCorroborationResponse: TypeAlias = CorroborationEnvelope


class ListCorroborationsResponse(TypedDict):
    corroborations: list[Corroboration]


CreateCorroborationResponse: TypeAlias = CorroborationEnvelope


class SetRegistryMonitoringResponse(TypedDict):
    monitoring: MonitoringCadence
    corroborations: int


UpdateCorroborationResponse: TypeAlias = CorroborationEnvelope

VerifyCorroborationResponse: TypeAlias = CorroborationEnvelope

ArchiveCorroborationResponse: TypeAlias = CorroborationEnvelope

ConvertCorroborationToSurfaceResponse: TypeAlias = SurfaceEnvelope


class ListCorroborationCandidatesResponse(TypedDict):
    candidates: list[CorroborationCandidate]
    dismissed: list[str]
    surveys_scanned: int


class DismissCorroborationCandidateResponse(TypedDict):
    dismissed: NotRequired[str]
    restored: NotRequired[str]


class GetLogbookResponse(TypedDict):
    logbook: list[LogbookItem]


CreateLogbookEntryResponse: TypeAlias = LogbookEntryEnvelope

UpdateLogbookEntryResponse: TypeAlias = LogbookEntryEnvelope


class DeleteLogbookEntryResponse(TypedDict):
    deleted: Literal[True]


RestoreLogbookEntryResponse: TypeAlias = LogbookEntryEnvelope


class ListQuestsResponse(TypedDict):
    quests: list[Quest]
    pending: NotRequired[QuestPending]


CreateQuestResponse: TypeAlias = QuestEnvelope

UpdateQuestResponse: TypeAlias = QuestEnvelope

CompleteQuestResponse: TypeAlias = QuestEnvelope

DismissQuestResponse: TypeAlias = QuestEnvelope

ReopenQuestResponse: TypeAlias = QuestEnvelope


class ListCompetitorScansResponse(TypedDict):
    competitor_scans: list[CompetitorScan]


CreateCompetitorScanResponse: TypeAlias = CompetitorScanEnvelope


class GetCompetitorScanResponse(TypedDict):
    competitor_scan: CompetitorScan
    report: CompetitorScanReport | None


UpdateCompetitorScanResponse: TypeAlias = CompetitorScanEnvelope

StartCompetitorScanResponse: TypeAlias = CompetitorScanEnvelope


class ListSourcesResponse(TypedDict):
    sources: list[Source]
    pagination: Pagination


class GetSourceResponse(TypedDict):
    source: Source


ListSourceChannelsResponse: TypeAlias = SourceChannels


class GetAccountSettingsResponse(TypedDict):
    account: Account


class UpdateAccountSettingsResponse(TypedDict):
    account: Account


GetCreditsResponse: TypeAlias = Credits


class TopupCreditsResponse(TypedDict):
    payment_url: str
    amount: str
    amount_minor: int
    currency: str


GetUsageResponse: TypeAlias = Usage


class ContactSupportResponse(TypedDict):
    sent: Literal[True]
    thread_id: str | None


class ListSupportThreadsResponse(TypedDict):
    threads: list[SupportThread]


class GetSupportThreadResponse(TypedDict):
    thread: SupportThread
