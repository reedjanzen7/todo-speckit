/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { flushPromises } from "@vue/test-utils";
import Login from "../src/views/Login.vue";
import authServices from "../src/services/authServices.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    loginUser: vi.fn(),
    logoutUser: vi.fn(),
    registerUser: vi.fn(),
  },
}));

async function mountLogin() {
  const router = await createTestRouter("/login");
  const { wrapper } = await mountWithPlugins(Login, { router });
  return { wrapper, router };
}

async function submit(wrapper) {
  await wrapper.get("form").trigger("submit");
  await flushPromises();
}

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    localStorage.clear();
    authServices.loginUser.mockReset();
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with invalid password", async () => {
      authServices.loginUser.mockRejectedValue({
        response: {
          status: 401,
          data: { message: "Invalid username or password." },
        },
      });

      const { wrapper, router } = await mountLogin();
      await wrapper.get('input[name="username"]').setValue("jdoe");
      await wrapper.get('input[name="password"]').setValue("wrong-password");
      await submit(wrapper);

      expect(authServices.loginUser).toHaveBeenCalled();
      expect(wrapper.find(".v-alert").text()).toContain("Invalid username or password.");
      expect(router.currentRoute.value.name).toBe("login");
    });

    it("User signs in with missing username", async () => {
      const { wrapper } = await mountLogin();
      await wrapper.get('input[name="password"]').setValue("password123");
      await submit(wrapper);

      expect(wrapper.text()).toContain("Username is required.");
      expect(authServices.loginUser).not.toHaveBeenCalled();
    });

    it("User signs in with missing password", async () => {
      const { wrapper } = await mountLogin();
      await wrapper.get('input[name="username"]').setValue("jdoe");
      await submit(wrapper);

      expect(wrapper.text()).toContain("Password is required.");
      expect(authServices.loginUser).not.toHaveBeenCalled();
    });
  });
});
