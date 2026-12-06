import uuid
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


@pytest.mark.asyncio
async def test_admin_rbac_and_auth_enforcement():
    suffix = uuid.uuid4().hex[:8]
    donor_email = f"kitchen_{suffix}@reserve.test"
    ngo_email = f"shelter_{suffix}@reserve.test"

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Anonymous user cannot read /auth/me, /admin/stats, or create listings
        assert (await client.get("/api/v1/auth/me")).status_code == 401
        assert (await client.get("/api/v1/admin/stats")).status_code == 401
        assert (await client.post("/api/v1/listings/", json={})).status_code == 401

        # 2. Cannot self-register as admin
        bad_admin = await client.post(
            "/api/v1/auth/register",
            json={
                "email": f"hacker_{suffix}@reserve.test",
                "password": "Password123!",
                "role": "admin",
                "organization_name": "Unauthorized Ops",
            },
        )
        assert bad_admin.status_code == 403

        # 3. Register real donor + log in + get profile
        reg_donor = await client.post(
            "/api/v1/auth/register",
            json={
                "email": donor_email,
                "password": "Password123!",
                "role": "donor",
                "organization_name": "Bistro Verification Test",
            },
        )
        assert reg_donor.status_code == 201
        donor_data = reg_donor.json()
        assert donor_data["user"]["role"] == "donor"
        assert donor_data["user"]["donor_id"] is not None
        donor_headers = {"Authorization": f"Bearer {donor_data['access_token']}"}

        # Donor cannot access admin endpoints
        assert (await client.get("/api/v1/admin/stats", headers=donor_headers)).status_code == 403
        assert (await client.get("/api/v1/admin/audit-logs", headers=donor_headers)).status_code == 403
        assert (
            await client.post(
                "/api/v1/admin/partners/p1/decision",
                json={"decision": "approved"},
                headers=donor_headers,
            )
        ).status_code == 403

        # 4. Wrong password rejected
        bad_login = await client.post(
            "/api/v1/auth/login",
            json={"email": donor_email, "password": "WrongPassword!"},
        )
        assert bad_login.status_code == 401

        # 5. Valid password login works
        ok_login = await client.post(
            "/api/v1/auth/login",
            json={"email": donor_email, "password": "Password123!"},
        )
        assert ok_login.status_code == 200
        assert ok_login.json()["user"]["organization_name"] == "Bistro Verification Test"

        # 6. Register NGO and confirm NGO cannot create donor listings
        reg_ngo = await client.post(
            "/api/v1/auth/register",
            json={
                "email": ngo_email,
                "password": "Password123!",
                "role": "ngo",
                "organization_name": "Shelter Care Test",
                "registration_number": "NGO-9942",
                "total_capacity_meals": 180,
            },
        )
        assert reg_ngo.status_code == 201
        ngo_data = reg_ngo.json()
        assert ngo_data["user"]["role"] == "ngo"
        assert ngo_data["user"]["verified"] is False
        ngo_headers = {"Authorization": f"Bearer {ngo_data['access_token']}"}
        assert (await client.post("/api/v1/listings/", json={}, headers=ngo_headers)).status_code == 403
        assert (await client.get("/api/v1/admin/stats", headers=ngo_headers)).status_code == 403

        # 7. Admin demo login can access admin stats, decide partners, and read audit logs
        admin_res = await client.post("/api/v1/auth/demo-login", json={"role": "admin"})
        assert admin_res.status_code == 200
        admin_headers = {"Authorization": f"Bearer {admin_res.json()['access_token']}"}

        stats_res = await client.get("/api/v1/admin/stats", headers=admin_headers)
        assert stats_res.status_code == 200
        assert stats_res.json()["system_health"] == "ok"

        decision_res = await client.post(
            f"/api/v1/admin/partners/{ngo_data['user']['ngo_id']}/decision",
            json={"decision": "approved"},
            headers=admin_headers,
        )
        assert decision_res.status_code == 200

        dispute_res = await client.post(
            "/api/v1/admin/disputes/DSP-409/status",
            json={"status": "investigating", "title": "Pickup delay"},
            headers=admin_headers,
        )
        assert dispute_res.status_code == 200

        logs_res = await client.get("/api/v1/admin/audit-logs", headers=admin_headers)
        assert logs_res.status_code == 200
        logs_json = logs_res.json()
        assert any(item["action"] == "partner_approved" for item in logs_json)
        assert any(item["action"] == "dispute_updated" for item in logs_json)
        assert all(item["created_at"].endswith("Z") or "+" in item["created_at"] for item in logs_json)


@pytest.mark.asyncio
async def test_oauth_and_otp_flows():
    suffix = uuid.uuid4().hex[:6]
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # OAuth cannot escalate to Admin
        escalated = await client.post(
            "/api/v1/auth/oauth",
            json={
                "provider": "google",
                "role": "admin",
                "email": f"oauth_{suffix}@example.com",
            },
        )
        assert escalated.status_code == 403

        # OAuth donor sandbox onboarding returns valid token & org
        ok_oauth = await client.post(
            "/api/v1/auth/oauth",
            json={
                "provider": "google",
                "role": "ngo",
                "email": f"ngo_oauth_{suffix}@example.com",
                "organization_name": "Sunrise Community Pantry",
            },
        )
        assert ok_oauth.status_code == 200
        assert ok_oauth.json()["auth_mode"] == "oauth_sandbox"
        assert ok_oauth.json()["user"]["organization_name"] == "Sunrise Community Pantry"

        # OTP flow rejects admin role
        otp_admin = await client.post(
            "/api/v1/auth/otp/send",
            json={"phone": "+919876543210", "role": "admin"},
        )
        assert otp_admin.status_code == 403

        # OTP send -> invalid verify -> valid verify
        otp_send = await client.post(
            "/api/v1/auth/otp/send",
            json={"phone": f"+919900{suffix[:6]}", "role": "donor"},
        )
        assert otp_send.status_code == 200
        code = otp_send.json()["sandbox_code"]

        bad_otp = await client.post(
            "/api/v1/auth/otp/verify",
            json={"phone": f"+919900{suffix[:6]}", "code": "000000", "role": "donor"},
        )
        assert bad_otp.status_code == 401

        ok_otp = await client.post(
            "/api/v1/auth/otp/verify",
            json={"phone": f"+919900{suffix[:6]}", "code": code, "role": "donor"},
        )
        assert ok_otp.status_code == 200
        assert ok_otp.json()["user"]["role"] == "donor"
