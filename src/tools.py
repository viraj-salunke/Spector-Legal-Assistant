import json
import re
from pathlib import Path
from langchain_core.tools import tool
from langchain_tavily import TavilySearch

ROOT = Path(__file__).resolve().parent.parent
POLICE = json.loads((ROOT / "data" / "police.json").read_text(encoding="utf-8"))
tavily = TavilySearch(
    max_results=4,
    include_domains=["indiankanoon.org", "sci.gov.in", "livelaw.in"])

def get_helpline(category: str) -> str:
    """Get helpline or control room numbers. category: police_emergency,
    cyber_crime_helpline, women_helpline, child_helpline, consumer_helpline,
    legal_aid, senior_citizen_infoline, traffic_control_room,
    railway_police_control_room, anti_corruption, south_region, central_region, east_region,
    west_region or north_region."""
    lines = {**POLICE["emergency_helplines"], **POLICE["regional_control_rooms"]}
    numbers = lines.get(category, lines["police_emergency"])
    return f"{category}: {', '.join(numbers)}"

def clean(text: str) -> str:
    text = re.sub(r"\(.*?\)", "", text.lower()).replace(".", "")
    return " ".join(re.findall(r"[a-z0-9]+", text))

def find_police_station(area: str, likely_station: str) -> str:
    """Get Mumbai police station numbers. area: place the user named.
    likely_station: the station you believe covers that place."""
    wanted = {clean(likely_station).removesuffix(" police station"), clean(area)}
    hits = [s for s in POLICE["police_stations"] if clean(s["name"]) in wanted]
    if not hits:
        return "Station not found. Ask for a landmark, or suggest calling 112."
    found = "\n".join(f"{s['name']}: {', '.join(s['numbers'])}" for s in hits)
    return f"{found}\nLikely match, not confirmed. Tell the user to call and check."

@tool(response_format="content_and_artifact")
def web_search_cases(query: str):
    """Search the web for Indian court judgments. No personal details in the query."""
    results = tavily.invoke({"query": query}).get("results", [])
    hits = [{"title": r["title"], "url": r["url"], "snippet": r["content"][:300]}
            for r in results]
    text = "\n\n".join(f"{r['title']}\n{r['content'][:800]}" for r in results)
    return text or "No cases found. Do not mention any case.", hits

MAPPING = json.loads((ROOT / "data" / "mapping.json").read_text(encoding="utf-8"))

def map_section(code: str, section: str) -> str:
    """Convert between old and new sections. code: IPC, CrPC or Evidence
    (the old law). section: an old or new section number."""
    new_law = {"IPC": "BNS", "CrPC": "BNSS", "Evidence": "BSA"}.get(code)
    hits = [f"{code} {old} -> {new_law} {new}"
            for old, new in MAPPING.get(code, {}).items()
            if section.upper() in (old, new)]
    return "; ".join(hits) or "Not in the verified map. Do not guess."

TOOLS = [get_helpline, find_police_station, map_section]