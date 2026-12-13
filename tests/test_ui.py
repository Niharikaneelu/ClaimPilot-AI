import os
import pytest
from playwright.sync_api import expect


@pytest.mark.skipif(not os.getenv("UI_URL"), reason="Needs web preview")
@pytest.mark.parametrize("width", [375, 1280])
def test_protected(page, width):
    page.set_viewport_size({"width": width, "height": 812})
    page.goto(os.environ["UI_URL"] + "/officer")
    expect(page.get_by_role("button", name="Sign in", exact=True)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.route("**/api/auth/login", lambda route: route.fulfill(status=401, json={}))
    page.locator("#email").fill("test@example.invalid")
    page.locator("#password").fill(os.urandom(12).hex())
    page.get_by_role("button", name="Sign in", exact=True).click()
    expect(page.get_by_role("alert")).to_be_visible()
