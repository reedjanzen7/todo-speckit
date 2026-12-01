/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import listServices from "../src/services/listServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/listServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
  },
}));

async function mountDashboard() {
  const { wrapper } = await mountWithPlugins(Dashboard, {
    global: {
      stubs: {
        VDialog: {
          name: "VDialog",
          props: ["modelValue"],
          template: '<div v-if="modelValue"><slot /></div>',
        },
      },
    },
  });
  await flushPromises();
  return wrapper;
}

function buttonByText(wrapper, text) {
  return wrapper.findAll("button").find((button) => button.text() === text);
}

describe("Feature 2 — Todo List Management", () => {
  beforeEach(() => {
    listServices.getLists.mockReset();
    listServices.createList.mockReset();
    listServices.updateList.mockReset();
    listServices.deleteList.mockReset();
    listServices.getLists.mockResolvedValue({ data: [] });
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      listServices.createList.mockResolvedValue({
        data: { id: 1, name: "Groceries", userId: 7 },
      });
      const wrapper = await mountDashboard();

      await buttonByText(wrapper, "+ New List").trigger("click");
      await wrapper.get('input[name="listName"]').setValue("Groceries");
      await buttonByText(wrapper, "Create").trigger("click");
      await flushPromises();

      expect(listServices.createList).toHaveBeenCalledWith({ name: "Groceries" });
      expect(wrapper.text()).toContain("Groceries");
      expect(wrapper.text()).not.toContain("New list");
    });

    it("User creates a list with an empty name", async () => {
      const wrapper = await mountDashboard();

      await buttonByText(wrapper, "+ New List").trigger("click");
      await wrapper.get('input[name="listName"]').setValue("   ");
      await buttonByText(wrapper, "Create").trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("List name is required.");
      expect(listServices.createList).not.toHaveBeenCalled();
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      listServices.getLists.mockResolvedValue({
        data: [
          { id: 1, name: "Work", userId: 7 },
          { id: 2, name: "Personal", userId: 7 },
        ],
      });
      const wrapper = await mountDashboard();

      expect(wrapper.text()).toContain("Work");
      expect(wrapper.text()).toContain("Personal");
      expect(wrapper.findAll('[aria-label="Edit list"]')).toHaveLength(2);
      expect(wrapper.findAll('[aria-label="Delete list"]')).toHaveLength(2);
    });

    it("User has no lists", async () => {
      const wrapper = await mountDashboard();

      expect(wrapper.text()).toContain("No lists yet. Create your first list.");
    });
  });

  describe("US-2.3 — Manage list rows", () => {
    it("List rows show edit and delete actions", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 7 }],
      });
      const wrapper = await mountDashboard();

      expect(wrapper.text()).toContain("Groceries");
      expect(wrapper.find('[aria-label="Edit list"]').exists()).toBe(true);
      expect(wrapper.find('[aria-label="Delete list"]').exists()).toBe(true);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 7 }],
      });
      listServices.updateList.mockResolvedValue({
        data: { id: 1, name: "Shopping", userId: 7 },
      });
      const wrapper = await mountDashboard();

      await wrapper.get('[aria-label="Edit list"]').trigger("click");
      await wrapper.get('input[name="listName"]').setValue("Shopping");
      await buttonByText(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(listServices.updateList).toHaveBeenCalledWith(1, { name: "Shopping" });
      expect(wrapper.text()).toContain("Shopping");
      expect(wrapper.text()).not.toContain("Groceries");
    });

    it("User deletes a list", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 7 }],
      });
      listServices.deleteList.mockResolvedValue({ data: { message: "List deleted." } });
      const wrapper = await mountDashboard();

      await wrapper.get('[aria-label="Delete list"]').trigger("click");
      await buttonByText(wrapper, "Delete").trigger("click");
      await flushPromises();

      expect(listServices.deleteList).toHaveBeenCalledWith(1);
      expect(wrapper.text()).not.toContain("Groceries");
      expect(wrapper.text()).toContain("No lists yet. Create your first list.");
    });
  });
});
