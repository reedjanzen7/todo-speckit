/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import { flushPromises } from "@vue/test-utils";
import MenuBar from "../src/components/MenuBar.vue";
import userServices from "../src/services/userServices.js";
import authServices from "../src/services/authServices.js";
import Utils from "../src/config/utils.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/userServices.js", () => ({
  default: {
    getUser: vi.fn(),
    updateUser: vi.fn(),
  },
}));

vi.mock("../src/services/authServices.js", () => ({
  default: {
    logoutUser: vi.fn(),
  },
}));

const sessionUser = {
  userId: 1,
  fName: "Jane",
  lName: "Doe",
  username: "jdoe",
  email: "jane@example.com",
  role: "worker",
  token: "token",
};

async function mountMenu() {
  const { wrapper, router } = await mountWithPlugins(MenuBar, {
    global: {
      stubs: {
        VAppBar: {
          name: "VAppBar",
          template: "<header><slot /></header>",
        },
        VMenu: {
          name: "VMenu",
          props: ["modelValue"],
          template: '<div><slot name="activator" :props="{}" /><div v-if="modelValue"><slot /></div></div>',
        },
        VDialog: {
          name: "VDialog",
          props: ["modelValue"],
          template: '<div v-if="modelValue"><slot /></div>',
        },
      },
    },
  });
  return { wrapper, router };
}

function buttonByText(wrapper, text) {
  return wrapper.findAll("button").find((button) => button.text() === text);
}

async function openMenu(wrapper) {
  await wrapper.get('[aria-label="Open profile"]').trigger("click");
  await flushPromises();
}

async function openEdit(wrapper) {
  await openMenu(wrapper);
  await buttonByText(wrapper, "Edit Profile").trigger("click");
  await flushPromises();
}

describe("Feature 4 — User Profile Management", () => {
  beforeEach(() => {
    localStorage.clear();
    Utils.setStore("user", sessionUser);
    userServices.getUser.mockReset();
    userServices.updateUser.mockReset();
    authServices.logoutUser.mockReset();
    userServices.getUser.mockResolvedValue({
      data: {
        id: 1,
        fName: "Jane",
        lName: "Doe",
        username: "jdoe",
        email: "jane@example.com",
        role: "worker",
      },
    });
    authServices.logoutUser.mockResolvedValue({ data: { message: "Signed out." } });
  });

  describe("US-4.1 — View profile from the menu bar", () => {
    it("User opens the profile dropdown from the menu bar", async () => {
      const { wrapper } = await mountMenu();
      await openMenu(wrapper);

      expect(wrapper.text()).toContain("Jane Doe");
      expect(wrapper.text()).toContain("jdoe");
      expect(wrapper.text()).toContain("jane@example.com");
      expect(buttonByText(wrapper, "Edit Profile")).toBeTruthy();
      expect(wrapper.text()).toContain("Log out");
    });
  });

  describe("US-4.2 — Edit profile", () => {
    it("User opens the edit profile dialog", async () => {
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);

      expect(wrapper.get('input[name="fName"]').element.value).toBe("Jane");
      expect(wrapper.get('input[name="lName"]').element.value).toBe("Doe");
      expect(wrapper.get('input[name="email"]').element.value).toBe("jane@example.com");
      expect(wrapper.get('input[name="username"]').element.value).toBe("jdoe");
    });

    it("User cancels the edit profile dialog", async () => {
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await wrapper.get('input[name="fName"]').setValue("Janet");
      await buttonByText(wrapper, "Cancel").trigger("click");

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(Utils.getStore("user").fName).toBe("Jane");
      expect(wrapper.find('input[name="fName"]').exists()).toBe(false);
    });

    it("User saves profile changes", async () => {
      userServices.updateUser.mockResolvedValue({
        data: {
          id: 1,
          fName: "Janet",
          lName: "Smith",
          email: "janet@example.com",
          username: "janet",
          role: "worker",
        },
      });
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await wrapper.get('input[name="fName"]').setValue("Janet");
      await wrapper.get('input[name="lName"]').setValue("Smith");
      await wrapper.get('input[name="email"]').setValue("janet@example.com");
      await wrapper.get('input[name="username"]').setValue("janet");
      await buttonByText(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(userServices.updateUser).toHaveBeenCalledWith(1, {
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "janet",
      });
      expect(Utils.getStore("user")).toMatchObject({
        userId: 1,
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "janet",
        token: "token",
      });
      expect(wrapper.find('input[name="fName"]').exists()).toBe(false);

      userServices.getUser.mockResolvedValue({
        data: {
          id: 1,
          fName: "Janet",
          lName: "Smith",
          email: "janet@example.com",
          username: "janet",
          role: "worker",
        },
      });
      await openMenu(wrapper);
      expect(wrapper.text()).toContain("Janet Smith");
      expect(wrapper.text()).toContain("janet");
      expect(wrapper.text()).toContain("janet@example.com");
    });

    it("User saves profile with invalid email format", async () => {
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await wrapper.get('input[name="email"]').setValue("notanemail");
      await buttonByText(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Enter a valid email address.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("User saves profile with mismatched passwords", async () => {
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await wrapper.get('input[name="password"]').setValue("password123");
      await wrapper.get('input[name="confirmPassword"]').setValue("different1");
      await buttonByText(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Passwords do not match.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("User saves profile with a password that is too short", async () => {
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await wrapper.get('input[name="password"]').setValue("short");
      await wrapper.get('input[name="confirmPassword"]').setValue("short");
      await buttonByText(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Password must be at least 8 characters.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("Profile update API returns an error", async () => {
      userServices.updateUser.mockRejectedValue({
        response: { status: 400, data: { message: "Username is already taken." } },
      });
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await buttonByText(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(wrapper.find(".v-alert").text()).toContain("Username is already taken.");
      expect(wrapper.find('input[name="fName"]').exists()).toBe(true);
    });
  });

  describe("US-4.3 — Log out from profile", () => {
    it("User logs out from the profile dropdown", async () => {
      const { wrapper, router } = await mountMenu();
      await openMenu(wrapper);
      await wrapper.get(".v-list-item").trigger("click");
      const logoutItem = wrapper.findAll(".v-list-item").find((item) => item.text().includes("Log out"));
      await logoutItem.trigger("click");
      await flushPromises();

      expect(authServices.logoutUser).toHaveBeenCalled();
      expect(Utils.getStore("user")).toBeNull();
      expect(router.currentRoute.value.name).toBe("login");
    });
  });

  describe("US-4.4 — Single logout entry point", () => {
    it("Menu bar does not show Sign out", async () => {
      const { wrapper } = await mountMenu();

      expect(wrapper.text()).not.toContain("Sign out");
      expect(buttonByText(wrapper, "Sign out")).toBeUndefined();
    });
  });
});
