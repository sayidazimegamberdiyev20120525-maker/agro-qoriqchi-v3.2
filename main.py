"""Agro-Qo'riqchi — FastAPI backend.

Water figures are planning estimates based on transparent demo coefficients,
not field-calibrated irrigation prescriptions. Replace the coefficients with
local ET0, crop-coefficient, weather, and soil-sensor data before deployment.
"""

from __future__ import annotations

from datetime import datetime, timezone
from io import BytesIO

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi import Request
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field

app = FastAPI(
    title="Agro-Qo'riqchi API",
    description="Smart farming and water-conservation demo for Uzbekistan.",
    version="1.0.0",
)
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

# All 14 administrative regions of Uzbekistan, represented by their regional
# centres. Coordinates are used by the frontend to request current model data
# from Open-Meteo; they are not physical farm sensor locations.
REGION_FACTORS: dict[str, float] = {
    "andijan": 0.98,
    "bukhara": 1.15,
    "fergana": 0.95,
    "jizzakh": 1.02,
    "karakalpakstan": 1.16,
    "kashkadarya": 1.10,
    "khorezm": 1.12,
    "namangan": 0.97,
    "navoi": 1.13,
    "samarkand": 0.98,
    "sirdarya": 1.03,
    "surkhandarya": 1.08,
    "tashkent_region": 1.00,
    "tashkent_city": 1.00,
}

REGION_METADATA = [
    {"id": "andijan", "name": "Andijan", "lat": 40.7833, "lon": 72.3333},
    {"id": "bukhara", "name": "Bukhara", "lat": 39.7747, "lon": 64.4286},
    {"id": "fergana", "name": "Fergana", "lat": 40.3864, "lon": 71.7864},
    {"id": "jizzakh", "name": "Jizzakh", "lat": 40.1158, "lon": 67.8422},
    {"id": "karakalpakstan", "name": "Nukus", "lat": 42.4531, "lon": 59.6103},
    {"id": "kashkadarya", "name": "Qarshi", "lat": 38.8606, "lon": 65.7890},
    {"id": "khorezm", "name": "Urgench", "lat": 41.5500, "lon": 60.6333},
    {"id": "namangan", "name": "Namangan", "lat": 40.9983, "lon": 71.6726},
    {"id": "navoi", "name": "Navoi", "lat": 40.1039, "lon": 65.3688},
    {"id": "samarkand", "name": "Samarkand", "lat": 39.6542, "lon": 66.9597},
    {"id": "sirdarya", "name": "Gulistan", "lat": 40.4897, "lon": 68.7842},
    {"id": "surkhandarya", "name": "Termez", "lat": 37.2242, "lon": 67.2783},
    {"id": "tashkent_region", "name": "Nurafshon", "lat": 41.0321, "lon": 69.3625},
    {"id": "tashkent_city", "name": "Tashkent", "lat": 41.3111, "lon": 69.2797},
]

# Approximate mid-season crop demand in mm/day. These are planning defaults,
# not crop-specific agronomic prescriptions.
CROP_MM_PER_DAY: dict[str, float] = {
    "cotton": 6.0,
    "wheat": 4.5,
    "tomato": 5.5,
    "apple": 4.0,
    "maize": 5.5,
    "potato": 4.5,
    "rice": 7.0,
    "grape": 4.5,
    "onion": 4.0,
    "melon": 5.0,
}

SOIL_FACTORS: dict[str, float] = {
    "sandy": 1.05,
    "sandy_loam": 1.03,
    "loamy": 1.00,
    "silt": 0.98,
    "clay": 0.95,
    "saline": 1.08,
}


# Application efficiency assumptions (fraction of delivered water reaching
# the crop root zone). They are scenario assumptions, not guaranteed values.
FLOOD_EFFICIENCY = 0.45
DRIP_EFFICIENCY = 0.90


class WaterRequest(BaseModel):
    region: str = Field(min_length=2, max_length=40)
    crop: str = Field(min_length=2, max_length=40)
    soil: str = Field(min_length=2, max_length=40)
    crop_custom_name: str | None = Field(default=None, max_length=80)
    soil_custom_name: str | None = Field(default=None, max_length=80)
    area: float = Field(gt=0, le=10000, description="Cultivated area in hectares")


def resolve_crop_rate(crop: str, custom_name: str | None) -> tuple[float, str]:
    """Return an indicative water-demand coefficient and how it was selected."""
    if crop in CROP_MM_PER_DAY:
        return CROP_MM_PER_DAY[crop], "crop_catalogue_mid_season_default"

    # Lightweight multilingual keyword rules for a user-entered crop name.
    # This is not a trained AI model; unknown names use a disclosed generic rate.
    name = (custom_name or crop).strip().casefold()
    aliases = (
        (("rice", "guruch", "sholi", "рис", "рисовая"), 7.0),
        (("cotton", "paxta", "хлопок"), 6.0),
        (("wheat", "bug‘doy", "bug'doy", "пшеница"), 4.5),
        (("tomato", "pomidor", "томат"), 5.5),
        (("apple", "olma", "яблон"), 4.0),
        (("maize", "corn", "makkajo‘xori", "makkajo'xori", "кукуруза"), 5.5),
        (("potato", "kartoshka", "картофель"), 4.5),
        (("grape", "uzum", "виноград"), 4.5),
        (("onion", "piyoz", "лук"), 4.0),
        (("melon", "qovun", "tarvuz", "дыня", "арбуз"), 5.0),
    )
    for words, rate in aliases:
        if any(word in name for word in words):
            return rate, "custom_name_keyword_estimate"
    return 5.0, "generic_custom_crop_estimate"


def resolve_soil_factor(soil: str, custom_name: str | None) -> tuple[float, str]:
    """Return a transparent soil-texture adjustment, including custom labels."""
    if soil in SOIL_FACTORS:
        return SOIL_FACTORS[soil], "soil_catalogue_default"
    name = (custom_name or soil).strip().casefold()
    if any(word in name for word in ("sand", "qum", "пес")):
        return 1.05, "custom_soil_keyword_estimate"
    if any(word in name for word in ("clay", "loy", "гил", "глин")):
        return 0.95, "custom_soil_keyword_estimate"
    if any(word in name for word in ("saline", "sho‘r", "sho'r", "shor", "засол")):
        return 1.08, "custom_soil_keyword_estimate"
    if any(word in name for word in ("silt", "chang", "ил")):
        return 0.98, "custom_soil_keyword_estimate"
    return 1.00, "generic_custom_soil_estimate"


def salinity_advice(region: str, soil: str) -> dict[str, dict[str, str]]:
    """Return localized risk guidance; this is a screening prompt, not a test."""
    soil_label = (soil or "").casefold()
    custom_salinity = any(word in soil_label for word in ("sho‘r", "sho'r", "shor", "saline", "засол"))
    custom_clay = any(word in soil_label for word in ("loy", "clay", "гил", "глин"))
    higher_risk = (
        region in {"bukhara", "khorezm", "karakalpakstan", "navoi", "kashkadarya"}
        or soil in {"clay", "saline"} or custom_salinity or custom_clay
    )
    if higher_risk:
        return {
            "level": "high",
            "risk": {"uz": "Yuqoriroq", "ru": "Повышенный", "en": "Elevated"},
            "advice": {
                "uz": "Tuproq sho‘rlanishini laboratoriya yoki dala to‘plami bilan tekshiring. Drenajni kuzating; drenaj yetarli bo‘lmasa, qo‘shimcha yuvish sug‘orishini rejalashtirmang.",
                "ru": "Проверьте засолённость почвы лабораторно или полевым набором. Контролируйте дренаж; не планируйте промывной полив при недостаточном дренаже.",
                "en": "Check soil salinity with a lab test or field kit. Monitor drainage; do not plan leaching irrigation where drainage is inadequate.",
            },
        }
    return {
        "level": "moderate",
        "risk": {"uz": "O‘rtacha", "ru": "Умеренный", "en": "Moderate"},
        "advice": {
            "uz": "Sho‘rlanish belgilarini va suvning sifatini mavsum davomida kuzating. Sug‘orishni tuproq namligi o‘lchoviga moslang.",
            "ru": "Наблюдайте за признаками засоления и качеством воды в течение сезона. Подстраивайте полив под измеренную влажность почвы.",
            "en": "Watch for salinity symptoms and monitor irrigation-water quality during the season. Adjust watering to measured soil moisture.",
        },
    }


@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse(request=request, name="index.html")


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "Agro-Qo'riqchi", "timestamp": datetime.now(timezone.utc).isoformat()}


@app.post("/api/calculate-water")
async def calculate_water(payload: WaterRequest):
    """Estimate daily net crop demand and compare flood vs drip application."""
    if payload.region not in REGION_FACTORS:
        raise HTTPException(status_code=422, detail="Unsupported Uzbekistan region")

    crop_mm_day, crop_method = resolve_crop_rate(payload.crop, payload.crop_custom_name)
    soil_factor, soil_method = resolve_soil_factor(payload.soil, payload.soil_custom_name)
    net_mm_day = crop_mm_day * REGION_FACTORS[payload.region] * soil_factor

    # 1 mm across 1 hectare equals 10 cubic metres.
    net_m3_day = net_mm_day * payload.area * 10
    flood_m3_day = net_m3_day / FLOOD_EFFICIENCY
    drip_m3_day = net_m3_day / DRIP_EFFICIENCY
    saved_m3_day = max(0.0, flood_m3_day - drip_m3_day)
    saved_percent = (saved_m3_day / flood_m3_day * 100) if flood_m3_day else 0.0

    return {
        "region": payload.region,
        "crop": payload.crop,
        "soil": payload.soil,
        "crop_custom_name": payload.crop_custom_name,
        "soil_custom_name": payload.soil_custom_name,
        "area_ha": payload.area,
        "estimated_crop_need_mm_day": round(net_mm_day, 2),
        "net_crop_requirement_m3_day": round(net_m3_day, 2),
        "traditional_flood_m3_day": round(flood_m3_day, 2),
        "smart_drip_m3_day": round(drip_m3_day, 2),
        "saved_m3_day": round(saved_m3_day, 2),
        "saved_liters_day": round(saved_m3_day * 1000, 0),
        "saved_percent": round(saved_percent, 1),
        "assumptions": {
            "flood_application_efficiency": FLOOD_EFFICIENCY,
            "drip_application_efficiency": DRIP_EFFICIENCY,
            "model": "Illustrative mid-season estimate; not a live weather or sensor reading.",
            "crop_method": crop_method,
            "soil_method": soil_method,
            "custom_input_note": "Custom crop and soil labels use simple multilingual keyword rules; unknown inputs fall back to generic planning assumptions. This is not an AI diagnosis or a calibrated field prescription.",
        },
        "salinity": salinity_advice(
            payload.region,
            payload.soil_custom_name if payload.soil == "custom" and payload.soil_custom_name else payload.soil,
        ),
    }


TREATMENT_STEPS = {
    "healthy": {
        "uz": [
            "Barglarni haftasiga bir necha marta tekshirib boring.",
            "Sug‘orishni ildiz zonasiga yo‘naltiring va tuproq namligini o‘lchang.",
            "O‘simlik atrofida havo aylanishi uchun yetarli masofa qoldiring.",
        ],
        "ru": [
            "Осматривайте листья несколько раз в неделю.",
            "Поливайте прикорневую зону и проверяйте влажность почвы.",
            "Оставляйте достаточно пространства для циркуляции воздуха.",
        ],
        "en": [
            "Inspect leaves several times each week.",
            "Water the root zone and check soil moisture.",
            "Leave enough space around plants for good airflow.",
        ],
    },
    "spots": {
        "uz": [
            "Ta’sirlangan barglarni ajratib oling; asboblarni ishlatishdan oldin va keyin tozalang.",
            "Barglarni uzoq vaqt nam qoldirmaslik uchun ertalab, ildizdan sug‘oring.",
            "O‘simlik qoldiqlarini daladan olib tashlang va aniq tashxis uchun agronomga ko‘rsating.",
        ],
        "ru": [
            "Удалите сильно поражённые листья; очищайте инструменты до и после работы.",
            "Поливайте утром под корень, чтобы листья не оставались надолго влажными.",
            "Уберите растительные остатки и покажите растение агроному для уточнения диагноза.",
        ],
        "en": [
            "Remove badly affected leaves; clean tools before and after use.",
            "Water at the base in the morning so foliage does not stay wet for long.",
            "Clear plant debris and ask an agronomist to confirm the cause.",
        ],
    },
    "stress": {
        "uz": [
            "Tuproq namligini ildiz chuqurligida tekshiring; faqat ustki qatlamga qarab xulosa qilmang.",
            "Sug‘orish tizimidagi oqish va notekis suv taqsimotini tekshiring.",
            "Sho‘rlanish ehtimoli bo‘lsa, tuproq va sug‘orish suvini tahlil qildiring; drenajni baholating.",
        ],
        "ru": [
            "Проверьте влажность почвы на глубине корней, а не только на поверхности.",
            "Проверьте систему полива на утечки и неравномерную подачу воды.",
            "При подозрении на засоление сдайте почву и воду на анализ и оцените дренаж.",
        ],
        "en": [
            "Check moisture at root depth rather than judging only by the surface.",
            "Inspect irrigation lines for leaks and uneven water delivery.",
            "If salinity is suspected, test soil and irrigation water and assess drainage.",
        ],
    },
    "uncertain": {
        "uz": [
            "Bargning ikki tomonini tabiiy yorug‘likda, soyasiz va yaqin masofadan suratga oling.",
            "Sug‘orish jadvali, tuproq namligi va yaqindagi ob-havo o‘zgarishlarini qayd eting.",
            "Kimyoviy yoki biologik vosita qo‘llashdan oldin mahalliy agronom bilan maslahat qiling.",
        ],
        "ru": [
            "Сфотографируйте обе стороны листа при естественном свете, без теней и крупным планом.",
            "Запишите график полива, влажность почвы и недавние изменения погоды.",
            "Перед применением любых средств проконсультируйтесь с местным агрономом.",
        ],
        "en": [
            "Photograph both sides of the leaf in natural light, close-up and without shadows.",
            "Record the watering schedule, soil moisture, and recent weather changes.",
            "Consult a local agronomist before applying any treatment product.",
        ],
    },
}

DIAGNOSIS_LABELS = {
    "healthy": {"uz": "Sog‘lom ko‘rinadi", "ru": "Выглядит здоровым", "en": "Healthy-looking"},
    "spots": {"uz": "Barg dog‘lanishi yoki erta kuyishga o‘xshash belgi", "ru": "Пятнистость или признаки, похожие на раннюю пятнистость", "en": "Possible leaf spot / blight-like damage"},
    "stress": {"uz": "Suv yoki sho‘rlanish stressi ehtimoli", "ru": "Возможен водный стресс или засоление", "en": "Possible water or salinity stress"},
    "uncertain": {"uz": "Aniq xulosa uchun surat yetarli emas", "ru": "Недостаточно данных для вывода", "en": "Image is inconclusive"},
}


async def read_and_analyze_image(file: UploadFile) -> dict:
    """Run conservative RGB heuristics; this is not a trained disease model."""
    allowed_types = {"image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=415, detail="Upload a JPEG, PNG, or WEBP image.")

    raw = await file.read(8 * 1024 * 1024 + 1)
    if len(raw) > 8 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image is too large. Maximum size is 8 MB.")
    if not raw:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")

    try:
        Image.MAX_IMAGE_PIXELS = 20_000_000
        image = Image.open(BytesIO(raw))
        image = ImageOps.exif_transpose(image).convert("RGB")
        image.thumbnail((320, 320))
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(status_code=400, detail="The uploaded file is not a valid supported image.")

    pixels = list(image.getdata())
    if not pixels:
        raise HTTPException(status_code=400, detail="Could not read image pixels.")

    green = yellow = brown = 0
    for r, g, b in pixels:
        if g > 55 and g > r * 1.12 and g > b * 1.04:
            green += 1
        if r > 90 and g > 75 and b < 115 and abs(r - g) < 85 and r >= b * 1.25:
            yellow += 1
        if 35 < r < 190 and g < r * 0.82 and b < r * 0.78:
            brown += 1

    total = len(pixels)
    green_ratio = green / total
    yellow_ratio = yellow / total
    brown_ratio = brown / total

    # Conservative thresholds: RGB ratios can be distorted by background,
    # lighting, camera white balance, and non-leaf pixels.
    if brown_ratio >= 0.16:
        key = "spots"
        confidence = "low"
    elif yellow_ratio >= 0.22:
        key = "stress"
        confidence = "low"
    elif green_ratio >= 0.52 and (yellow_ratio + brown_ratio) < 0.20:
        key = "healthy"
        confidence = "low"
    else:
        key = "uncertain"
        confidence = "low"

    return {
        "status": key,
        "diagnosis": DIAGNOSIS_LABELS[key],
        "confidence": confidence,
        "pixel_indicators": {
            "green_ratio": round(green_ratio, 3),
            "yellow_ratio": round(yellow_ratio, 3),
            "brown_ratio": round(brown_ratio, 3),
        },
        "treatment_steps": TREATMENT_STEPS[key],
        "disclaimer": {
            "uz": "Bu oddiy rang tahliliga asoslangan dastlabki skrining, kasallik tashxisi emas. Suratdagi yorug‘lik va fon natijaga ta’sir qiladi. Muhim qarorlar uchun agronom yoki o‘simlik klinikasiga murojaat qiling.",
            "ru": "Это предварительная проверка по цвету, а не диагноз. Освещение и фон влияют на результат. Для важных решений обратитесь к агроному или в лабораторию растений.",
            "en": "This is a preliminary colour-based screen, not a diagnosis. Lighting and background affect results. Consult an agronomist or plant clinic before making treatment decisions.",
        },
    }


@app.post("/api/analyze-leaf")
async def analyze_leaf(file: UploadFile = File(...)):
    return await read_and_analyze_image(file)


@app.get("/api/regions")
async def get_regions():
    """Return regional-centre coordinates for live model data fetched by the UI."""
    return {
        "source": "Open-Meteo Forecast API coordinates; model data, not field sensors",
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "regions": REGION_METADATA,
    }
