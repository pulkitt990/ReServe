import pytest
from httpx import AsyncClient, ASGITransport
from datetime import datetime, timedelta
from app.main import app


@pytest.mark.asyncio
async def test_get_listings():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/listings/")
        assert response.status_code == 200
        listings = response.json()
        assert isinstance(listings, list)
        assert len(listings) >= 1
        first = listings[0]
        assert "minutes_to_expiry" in first
        assert "status" in first
        assert "food_type" in first


@pytest.mark.asyncio
async def test_create_and_lifecycle_listing():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Authenticate as demo donor
        auth_res = await client.post("/api/v1/auth/demo-login", json={"role": "donor"})
        assert auth_res.status_code == 200
        token = auth_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Create a fresh listing
        now = datetime.utcnow()
        payload = {
            "title": "Fresh Tomato Soup and Baguettes",
            "food_type": "cooked_meals",
            "quantity_meals": 30,
            "description": "Prepared today for charity test run",
            "pickup_address": "Test Hub, 100 Civic Center",
            "latitude": 28.5800,
            "longitude": 77.3150,
            "prep_time": now.isoformat(),
            "expiry_time": (now + timedelta(hours=4)).isoformat(),
            "dietary_flags": ["vegetarian"],
            "allergens": ["gluten"],
            "storage_temp": "hot_65c",
            "packaging_condition": "sealed_containers",
        }
        res = await client.post("/api/v1/listings/", json=payload, headers=headers)
        assert res.status_code == 201
        created = res.json()
        listing_id = created["id"]
        assert created["status"] == "open"
        assert created["quantity_meals"] == 30
        assert created["minutes_to_expiry"] > 0
        assert created["allergens"] == ["gluten"]
        assert created["handover_code"].startswith("RS-")

        # 2. Transition: Open -> Allocated
        res_alloc = await client.patch(
            f"/api/v1/listings/{listing_id}/status",
            json={"status": "allocated"},
            headers=headers,
        )
        assert res_alloc.status_code == 200
        assert res_alloc.json()["status"] == "allocated"

        # 3. Attempt invalid handover code before valid pickup
        res_bad_code = await client.patch(
            f"/api/v1/listings/{listing_id}/status",
            json={"status": "picked_up", "handover_code": "BAD-CODE"},
            headers=headers,
        )
        assert res_bad_code.status_code == 400

        # 4. Transition: Allocated -> Picked Up (with valid handover code)
        res_picked = await client.patch(
            f"/api/v1/listings/{listing_id}/status",
            json={"status": "picked_up", "handover_code": created["handover_code"]},
            headers=headers,
        )
        assert res_picked.status_code == 200
        assert res_picked.json()["status"] == "picked_up"

        # 5. Attempt invalid transition on picked up terminal state
        res_invalid = await client.patch(
            f"/api/v1/listings/{listing_id}/status",
            json={"status": "open"},
            headers=headers,
        )
        assert res_invalid.status_code == 400


@pytest.mark.asyncio
async def test_create_listing_normalizes_timezone_aware_datetimes():
    from datetime import timezone
    from app.core.database import AsyncSessionLocal
    from app.models.entities import Listing
    from sqlalchemy.future import select

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        auth_res = await client.post("/api/v1/auth/demo-login", json={"role": "donor"})
        assert auth_res.status_code == 200
        headers = {"Authorization": f"Bearer {auth_res.json()['access_token']}"}

        now_utc = datetime.now(timezone.utc)
        payload = {
            "title": "Timezone Aware ISO Bakery Box",
            "food_type": "bakery",
            "quantity_meals": 25,
            "description": "Tests ISO Z and offset datetimes against naive DB DateTime columns",
            "pickup_address": "12 High Street Arcade",
            "latitude": 28.5625,
            "longitude": 77.3315,
            "prep_time": now_utc.isoformat().replace("+00:00", "Z"),
            "expiry_time": (now_utc + timedelta(hours=3)).isoformat(),
            "dietary_flags": ["vegetarian"],
            "allergens": ["gluten"],
            "storage_temp": "ambient",
            "packaging_condition": "sealed_crates",
        }
        res = await client.post("/api/v1/listings/", json=payload, headers=headers)
        assert res.status_code == 201
        listing_id = res.json()["id"]

        async with AsyncSessionLocal() as db:
            db_res = await db.execute(select(Listing).where(Listing.id == listing_id))
            row = db_res.scalar_one()
            assert row.prep_time.tzinfo is None
            assert row.expiry_time.tzinfo is None
