/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import listServices from "../src/services/listServices.js";
import todoServices from "../src/services/todoServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/listServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
  },
}));

vi.mock("../src/services/todoServices.js", () => ({
  default: {
    getTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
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
    todoServices.getTodos.mockReset();
    todoServices.createTodo.mockReset();
    todoServices.updateTodo.mockReset();
    todoServices.deleteTodo.mockReset();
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

function todoRecord(overrides = {}) {
  return {
    id: 10,
    listId: 1,
    title: "Buy milk",
    completed: false,
    userId: 7,
    createdAt: "2026-07-02T12:05:00.000Z",
    updatedAt: "2026-07-02T12:05:00.000Z",
    ...overrides,
  };
}

async function openItems(wrapper, listName) {
  await wrapper.get(`[aria-label="View items for ${listName}"]`).trigger("click");
  await flushPromises();
}

describe("Feature 3 — Todo List Item Management", () => {
  beforeEach(() => {
    listServices.getLists.mockReset();
    listServices.createList.mockReset();
    listServices.updateList.mockReset();
    listServices.deleteList.mockReset();
    listServices.getLists.mockResolvedValue({ data: [] });
    todoServices.getTodos.mockReset();
    todoServices.createTodo.mockReset();
    todoServices.updateTodo.mockReset();
    todoServices.deleteTodo.mockReset();
    todoServices.getTodos.mockResolvedValue({ data: [] });
  });

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 7 }],
      });
      todoServices.createTodo.mockResolvedValue({ data: todoRecord() });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Groceries");
      await buttonByText(wrapper, "+ Add Item").trigger("click");
      await wrapper.get('input[name="todoTitle"]').setValue("Buy milk");
      await buttonByText(wrapper, "Add").trigger("click");
      await flushPromises();

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, { title: "Buy milk" });
      expect(wrapper.text()).toContain("Buy milk");
    });

    it("User adds a todo with an empty title", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 7 }],
      });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Groceries");
      await buttonByText(wrapper, "+ Add Item").trigger("click");
      await wrapper.get('input[name="todoTitle"]').setValue("   ");
      await buttonByText(wrapper, "Add").trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Todo title is required.");
      expect(todoServices.createTodo).not.toHaveBeenCalled();
    });

    it("Add item is only available inside the items dialog", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 7 }],
      });
      const wrapper = await mountDashboard();

      expect(wrapper.text()).not.toContain("+ Add Item");
      expect(wrapper.find('input[name="todoTitle"]').exists()).toBe(false);
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("List items dialog shows empty state", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 2, name: "Personal", userId: 7 }],
      });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Personal");

      expect(wrapper.text()).toContain("No todos in this list yet.");
    });

    it("User opens items for different lists", async () => {
      listServices.getLists.mockResolvedValue({
        data: [
          { id: 1, name: "Work", userId: 7 },
          { id: 2, name: "Personal", userId: 7 },
        ],
      });
      todoServices.getTodos.mockImplementation((listId) => {
        if (listId === 2) {
          return Promise.resolve({
            data: [todoRecord({ id: 3, listId: 2, title: "Call mom" })],
          });
        }
        return Promise.resolve({
          data: [
            todoRecord({ id: 1, listId: 1, title: "Email client", createdAt: "2026-07-01T00:00:00.000Z" }),
            todoRecord({ id: 2, listId: 1, title: "Write report", createdAt: "2026-07-02T00:00:00.000Z" }),
          ],
        });
      });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Personal");
      expect(wrapper.text()).toContain("Call mom");
      expect(wrapper.text()).not.toContain("Email client");
      expect(wrapper.text()).not.toContain("Write report");

      await buttonByText(wrapper, "Close").trigger("click");
      await openItems(wrapper, "Work");

      expect(wrapper.text()).toContain("Email client");
      expect(wrapper.text()).toContain("Write report");
      expect(wrapper.text()).not.toContain("Call mom");
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 7 }],
      });
      todoServices.getTodos.mockResolvedValue({ data: [todoRecord()] });
      todoServices.updateTodo.mockResolvedValue({ data: todoRecord({ completed: true }) });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Groceries");
      await wrapper.get('input[aria-label="Mark Buy milk complete"]').setValue(true);
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: true });
      expect(wrapper.find(".text-decoration-line-through").text()).toContain("Buy milk");
    });

    it("User marks a completed todo as incomplete", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 7 }],
      });
      todoServices.getTodos.mockResolvedValue({ data: [todoRecord({ completed: true })] });
      todoServices.updateTodo.mockResolvedValue({ data: todoRecord({ completed: false }) });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Groceries");
      await wrapper.get('input[aria-label="Mark Buy milk complete"]').setValue(false);
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: false });
      expect(wrapper.find(".text-decoration-line-through").exists()).toBe(false);
      expect(wrapper.text()).toContain("Buy milk");
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 7 }],
      });
      todoServices.getTodos.mockResolvedValue({ data: [todoRecord()] });
      todoServices.updateTodo.mockResolvedValue({ data: todoRecord({ title: "Buy oat milk" }) });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Groceries");
      await wrapper.get('[aria-label="Edit todo"]').trigger("click");
      await wrapper.get('input[name="todoTitle"]').setValue("Buy oat milk");
      await buttonByText(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { title: "Buy oat milk", dueDate: null });
      expect(wrapper.text()).toContain("Buy oat milk");
      expect(wrapper.text()).not.toContain("Buy milk");
    });

    it("User deletes a todo", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 7 }],
      });
      todoServices.getTodos.mockResolvedValue({ data: [todoRecord()] });
      todoServices.deleteTodo.mockResolvedValue({ data: { message: "Todo deleted." } });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Groceries");
      await wrapper.get('[aria-label="Delete todo"]').trigger("click");
      await buttonByText(wrapper, "Delete").trigger("click");
      await flushPromises();

      expect(todoServices.deleteTodo).toHaveBeenCalledWith(10);
      expect(wrapper.text()).not.toContain("Buy milk");
      expect(wrapper.text()).toContain("No todos in this list yet.");
    });
  });
});

function localDate(offsetDays) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatDueDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

describe("Feature 5 — Todo Due Date", () => {
  beforeEach(() => {
    listServices.getLists.mockReset();
    listServices.createList.mockReset();
    listServices.updateList.mockReset();
    listServices.deleteList.mockReset();
    listServices.getLists.mockResolvedValue({ data: [{ id: 1, name: "Groceries", userId: 7 }] });
    todoServices.getTodos.mockReset();
    todoServices.createTodo.mockReset();
    todoServices.updateTodo.mockReset();
    todoServices.deleteTodo.mockReset();
    todoServices.getTodos.mockResolvedValue({ data: [] });
  });

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      todoServices.createTodo.mockResolvedValue({
        data: todoRecord({ dueDate: "2026-07-15" }),
      });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Groceries");
      await buttonByText(wrapper, "+ Add Item").trigger("click");
      await wrapper.get('input[name="todoTitle"]').setValue("Buy milk");
      await wrapper.get('input[name="dueDate"]').setValue("2026-07-15");
      await buttonByText(wrapper, "Add").trigger("click");
      await flushPromises();

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, {
        title: "Buy milk",
        dueDate: "2026-07-15",
      });
      expect(wrapper.text()).toContain("Jul 15, 2026");
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [todoRecord()] });
      todoServices.updateTodo.mockResolvedValue({
        data: todoRecord({ dueDate: "2026-07-20" }),
      });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Groceries");
      await wrapper.get('[aria-label="Edit todo"]').trigger("click");
      await wrapper.get('input[name="dueDate"]').setValue("2026-07-20");
      await buttonByText(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: "2026-07-20",
      });
      expect(wrapper.text()).toContain("Jul 20, 2026");
    });

    it("User clears a due date when editing a todo", async () => {
      todoServices.getTodos.mockResolvedValue({
        data: [todoRecord({ dueDate: "2026-07-20" })],
      });
      todoServices.updateTodo.mockResolvedValue({ data: todoRecord({ dueDate: null }) });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Groceries");
      expect(wrapper.text()).toContain("Jul 20, 2026");
      await wrapper.get('[aria-label="Edit todo"]').trigger("click");
      await wrapper.get('input[name="dueDate"]').setValue("");
      await buttonByText(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: null,
      });
      expect(wrapper.text()).not.toContain("Jul 20, 2026");
    });
  });

  describe("US-5.4 — Spot overdue todos", () => {
    it("Incomplete todo past due date is styled as overdue", async () => {
      const yesterday = localDate(-1);
      todoServices.getTodos.mockResolvedValue({
        data: [todoRecord({ dueDate: yesterday, completed: false })],
      });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Groceries");

      const due = wrapper.get(".todo-due");
      expect(due.text()).toBe(formatDueDate(yesterday));
      expect(due.classes()).toContain("text-error");
    });

    it("Completed todo past due date is not styled as overdue", async () => {
      const yesterday = localDate(-1);
      todoServices.getTodos.mockResolvedValue({
        data: [todoRecord({ dueDate: yesterday, completed: true })],
      });
      const wrapper = await mountDashboard();

      await openItems(wrapper, "Groceries");

      const due = wrapper.get(".todo-due");
      expect(due.text()).toBe(formatDueDate(yesterday));
      expect(due.classes()).not.toContain("text-error");
    });
  });
});

