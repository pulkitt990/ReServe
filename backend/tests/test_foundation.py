import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


@pytest.mark.asyncio
async def test_health_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert "version" in data


@pytest.mark.asyncio
async def test_router_endpoints_mounted():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # /auth/me must reject anonymous calls
        r_auth_unauth = await ac.get("/api/v1/auth/me")
        assert r_auth_unauth.status_code == 401

        # Authenticated demo donor can reach /auth/me
        demo_res = await ac.post("/api/v1/auth/demo-login", json={"role": "donor"})
        assert demo_res.status_code == 200
        token = demo_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        r_auth = await ac.get("/api/v1/auth/me", headers=headers)
        assert r_auth.status_code == 200
        assert r_auth.json()["role"] == "donor"

        r_listings = await ac.get("/api/v1/listings/")
        assert r_listings.status_code == 200

        r_forecast = await ac.get("/api/v1/forecasting/donor/1")
        assert r_forecast.status_code == 200

        r_allocate = await ac.post("/api/v1/allocation/allocate/nonexistent", headers=headers)
        assert r_allocate.status_code in (200, 404)

        r_explain = await ac.get("/api/v1/explanation/allocation/1")
        assert r_explain.status_code in (200, 404)
