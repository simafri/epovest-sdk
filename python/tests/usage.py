"""What the README shows, TYPE CHECKED: mypy reads this file and nothing runs it.

An excerpt of a README is checked nowhere, and the types are the part of this SDK that a test at run
time never sees.
"""

from __future__ import annotations

from epovest import AsyncEpovest, Epovest, TrackerUpdate


def quickstart() -> None:
    with Epovest(api_key="epo_...") as epovest:
        tracker = epovest.create_tracker(
            body={
                "title": "Market watch",
                "prompts": ["Which GEO tracking solution should I choose?"],
                "engines": ["chatgpt", "claude"],
                "frequency": "weekly",
                "resolution": "hd",
                "keywords": [{"keyword": "Epovest", "favorite": True}],
                "analysts": ["keyword_presence", "share_of_voice"],
            }
        )["tracker"]
        epovest.start_tracker(tracker["id"])
        epovest.get_results(tracker["id"], analyst="keyword_presence")["scores"]

        # Only the fields that change: an update asks for none of what a creation requires.
        update: TrackerUpdate = {"title": "Market watch, 2027"}
        epovest.update_tracker(tracker["id"], body=update)


async def asynchronous(tracker_id: str) -> None:
    async with AsyncEpovest(api_key="epo_...") as epovest:
        await epovest.get_responses(tracker_id, engine="claude", tone="negative")
