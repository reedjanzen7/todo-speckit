<script setup>
import { onMounted, ref } from "vue";
import listServices from "../services/listServices.js";
import todoServices from "../services/todoServices.js";

const lists = ref([]);
const loading = ref(false);
const errorMessage = ref("");
const dialogError = ref("");
const saving = ref(false);
const draftName = ref("");
const createOpen = ref(false);
const editOpen = ref(false);
const deleteOpen = ref(false);
const selectedList = ref(null);
const createForm = ref(null);
const editForm = ref(null);
const itemsOpen = ref(false);
const todos = ref([]);
const todosLoading = ref(false);
const todoError = ref("");
const todoDialogError = ref("");
const addOpen = ref(false);
const editTodoOpen = ref(false);
const deleteTodoOpen = ref(false);
const selectedTodo = ref(null);
const draftTitle = ref("");
const draftDueDate = ref("");
const addForm = ref(null);
const editTodoForm = ref(null);

const nameRules = [(value) => !!value?.trim() || "List name is required."];
const titleRules = [(value) => !!value?.trim() || "Todo title is required."];
const dueDateRules = [
  (value) => !value || isCalendarDate(value) || "Due date must be a valid date in YYYY-MM-DD format.",
];

function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function formatDueDate(value) {
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isOverdue(todo) {
  if (todo.completed || !todo.dueDate) {
    return false;
  }
  const [year, month, day] = String(todo.dueDate).slice(0, 10).split("-").map(Number);
  const due = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
}

function sortByName(rows) {
  return [...rows].sort((left, right) => left.name.localeCompare(right.name));
}

async function loadLists() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const response = await listServices.getLists();
    lists.value = sortByName(response.data);
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Unable to load lists.";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  draftName.value = "";
  dialogError.value = "";
  createOpen.value = true;
}

function openEdit(list) {
  selectedList.value = list;
  draftName.value = list.name;
  dialogError.value = "";
  editOpen.value = true;
}

function openDelete(list) {
  selectedList.value = list;
  dialogError.value = "";
  deleteOpen.value = true;
}

async function createList() {
  dialogError.value = "";
  const result = await createForm.value.validate();
  const valid = typeof result === "boolean" ? result : result.valid;
  if (!valid) {
    return;
  }

  saving.value = true;
  try {
    const response = await listServices.createList({ name: draftName.value.trim() });
    lists.value = sortByName([...lists.value, response.data]);
    createOpen.value = false;
  } catch (error) {
    dialogError.value = error.response?.data?.message || "Unable to create list.";
  } finally {
    saving.value = false;
  }
}

async function renameList() {
  dialogError.value = "";
  const result = await editForm.value.validate();
  const valid = typeof result === "boolean" ? result : result.valid;
  if (!valid) {
    return;
  }

  saving.value = true;
  try {
    const response = await listServices.updateList(selectedList.value.id, {
      name: draftName.value.trim(),
    });
    lists.value = sortByName(
      lists.value.map((list) => (list.id === response.data.id ? response.data : list))
    );
    editOpen.value = false;
  } catch (error) {
    dialogError.value = error.response?.data?.message || "Unable to rename list.";
  } finally {
    saving.value = false;
  }
}

async function deleteList() {
  saving.value = true;
  dialogError.value = "";
  try {
    await listServices.deleteList(selectedList.value.id);
    lists.value = lists.value.filter((list) => list.id !== selectedList.value.id);
    deleteOpen.value = false;
  } catch (error) {
    dialogError.value = error.response?.data?.message || "Unable to delete list.";
  } finally {
    saving.value = false;
  }
}

function sortTodos(rows) {
  return [...rows].sort((left, right) => {
    if (left.completed !== right.completed) {
      return left.completed ? 1 : -1;
    }
    return new Date(left.createdAt) - new Date(right.createdAt);
  });
}

function replaceTodo(updated) {
  todos.value = sortTodos(todos.value.map((todo) => (todo.id === updated.id ? updated : todo)));
}

async function openItems(list) {
  selectedList.value = list;
  itemsOpen.value = true;
  addOpen.value = false;
  editTodoOpen.value = false;
  deleteTodoOpen.value = false;
  todos.value = [];
  todoError.value = "";
  todosLoading.value = true;
  try {
    const response = await todoServices.getTodos(list.id);
    todos.value = sortTodos(response.data);
  } catch (error) {
    todoError.value = error.response?.data?.message || "Unable to load todos.";
  } finally {
    todosLoading.value = false;
  }
}

function openAddTodo() {
  draftTitle.value = "";
  draftDueDate.value = "";
  todoDialogError.value = "";
  addOpen.value = true;
}

function openEditTodo(todo) {
  selectedTodo.value = todo;
  draftTitle.value = todo.title;
  draftDueDate.value = todo.dueDate ? String(todo.dueDate).slice(0, 10) : "";
  todoDialogError.value = "";
  editTodoOpen.value = true;
}

function openDeleteTodo(todo) {
  selectedTodo.value = todo;
  todoDialogError.value = "";
  deleteTodoOpen.value = true;
}

async function createTodo() {
  todoDialogError.value = "";
  const result = await addForm.value.validate();
  const valid = typeof result === "boolean" ? result : result.valid;
  if (!valid) {
    return;
  }

  saving.value = true;
  try {
    const payload = { title: draftTitle.value.trim() };
    if (draftDueDate.value) {
      payload.dueDate = draftDueDate.value;
    }
    const response = await todoServices.createTodo(selectedList.value.id, payload);
    todos.value = sortTodos([...todos.value, response.data]);
    addOpen.value = false;
  } catch (error) {
    todoDialogError.value = error.response?.data?.message || "Unable to add todo.";
  } finally {
    saving.value = false;
  }
}

async function saveTodo() {
  todoDialogError.value = "";
  const result = await editTodoForm.value.validate();
  const valid = typeof result === "boolean" ? result : result.valid;
  if (!valid) {
    return;
  }

  saving.value = true;
  try {
    const response = await todoServices.updateTodo(selectedTodo.value.id, {
      title: draftTitle.value.trim(),
      dueDate: draftDueDate.value || null,
    });
    replaceTodo(response.data);
    editTodoOpen.value = false;
  } catch (error) {
    todoDialogError.value = error.response?.data?.message || "Unable to update todo.";
  } finally {
    saving.value = false;
  }
}

async function toggleTodo(todo, completed) {
  todoError.value = "";
  try {
    const response = await todoServices.updateTodo(todo.id, { completed });
    replaceTodo(response.data);
  } catch (error) {
    todoError.value = error.response?.data?.message || "Unable to update todo.";
  }
}

async function removeTodo() {
  saving.value = true;
  todoDialogError.value = "";
  try {
    await todoServices.deleteTodo(selectedTodo.value.id);
    todos.value = todos.value.filter((todo) => todo.id !== selectedTodo.value.id);
    deleteTodoOpen.value = false;
  } catch (error) {
    todoDialogError.value = error.response?.data?.message || "Unable to delete todo.";
  } finally {
    saving.value = false;
  }
}

onMounted(loadLists);
</script>

<template>
  <v-container class="py-8">
    <div class="d-flex align-center justify-space-between mb-6">
      <h1 class="text-h4">My Lists</h1>
      <v-btn color="primary" variant="elevated" class="oc-cta" @click="openCreate">+ New List</v-btn>
    </div>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />
    <v-alert v-if="errorMessage" type="error" class="mb-4">{{ errorMessage }}</v-alert>
    <p v-if="!loading && !errorMessage && lists.length === 0" class="text-body-1">
      No lists yet. Create your first list.
    </p>

    <v-list v-if="!loading && lists.length > 0" bg-color="surface" rounded="lg">
      <v-list-item v-for="list in lists" :key="list.id">
        <v-list-item-title>{{ list.name }}</v-list-item-title>
        <template #append>
          <v-btn
            icon
            size="small"
            :aria-label="`View items for ${list.name}`"
            @click="openItems(list)"
          >
            <v-icon>mdi-format-list-checks</v-icon>
          </v-btn>
          <v-btn icon size="small" aria-label="Edit list" @click="openEdit(list)">
            <v-icon>mdi-pencil</v-icon>
          </v-btn>
          <v-btn icon size="small" aria-label="Delete list" @click="openDelete(list)">
            <v-icon>mdi-delete</v-icon>
          </v-btn>
        </template>
      </v-list-item>
    </v-list>

    <v-dialog v-model="createOpen" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>New list</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-alert v-if="dialogError" type="error" class="mb-4">{{ dialogError }}</v-alert>
          <v-form ref="createForm" @submit.prevent="createList">
            <v-text-field v-model="draftName" name="listName" label="List name" :rules="nameRules" />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" color="secondary" @click="createOpen = false">Cancel</v-btn>
          <v-btn color="primary" variant="elevated" class="oc-cta" :loading="saving" @click="createList">
            Create
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editOpen" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>Rename list</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-alert v-if="dialogError" type="error" class="mb-4">{{ dialogError }}</v-alert>
          <v-form ref="editForm" @submit.prevent="renameList">
            <v-text-field v-model="draftName" name="listName" label="List name" :rules="nameRules" />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" color="secondary" @click="editOpen = false">Cancel</v-btn>
          <v-btn color="primary" variant="elevated" class="oc-cta" :loading="saving" @click="renameList">
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteOpen" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>Delete list</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-alert v-if="dialogError" type="error" class="mb-4">{{ dialogError }}</v-alert>
          Delete {{ selectedList?.name }}?
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" color="secondary" @click="deleteOpen = false">Cancel</v-btn>
          <v-btn color="primary" variant="elevated" class="oc-cta" :loading="saving" @click="deleteList">
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="itemsOpen" max-width="640">
      <v-card>
        <v-card-item>
          <v-card-title>{{ selectedList?.name }} — Items</v-card-title>
        </v-card-item>
        <v-card-text>
          <div class="d-flex justify-end mb-4">
            <v-btn color="primary" variant="elevated" class="oc-cta" @click="openAddTodo">+ Add Item</v-btn>
          </div>
          <v-progress-linear v-if="todosLoading" indeterminate color="primary" class="mb-4" />
          <v-alert v-if="todoError" type="error" class="mb-4">{{ todoError }}</v-alert>
          <p v-if="!todosLoading && !todoError && todos.length === 0">No todos in this list yet.</p>
          <v-list v-if="!todosLoading && todos.length > 0">
            <v-list-item v-for="todo in todos" :key="todo.id">
              <template #prepend>
                <v-checkbox
                  :model-value="todo.completed"
                  :aria-label="`Mark ${todo.title} complete`"
                  hide-details
                  density="compact"
                  @update:model-value="(value) => toggleTodo(todo, value)"
                />
              </template>
              <v-list-item-title
                :class="{ 'text-decoration-line-through text-medium-emphasis': todo.completed }"
              >
                {{ todo.title }}
              </v-list-item-title>
              <v-list-item-subtitle v-if="todo.dueDate">
                <span class="todo-due" :class="{ 'text-error': isOverdue(todo) }">{{ formatDueDate(todo.dueDate) }}</span>
              </v-list-item-subtitle>
              <template #append>
                <v-btn icon size="small" aria-label="Edit todo" @click="openEditTodo(todo)">
                  <v-icon>mdi-pencil</v-icon>
                </v-btn>
                <v-btn icon size="small" aria-label="Delete todo" @click="openDeleteTodo(todo)">
                  <v-icon>mdi-delete</v-icon>
                </v-btn>
              </template>
            </v-list-item>
          </v-list>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" color="secondary" @click="itemsOpen = false">Close</v-btn>
        </v-card-actions>

        <v-dialog v-model="addOpen" max-width="480">
          <v-card>
            <v-card-item>
              <v-card-title>Add item</v-card-title>
            </v-card-item>
            <v-card-text>
              <v-alert v-if="todoDialogError" type="error" class="mb-4">{{ todoDialogError }}</v-alert>
              <v-form ref="addForm" @submit.prevent="createTodo">
                <v-text-field v-model="draftTitle" name="todoTitle" label="Todo title" :rules="titleRules" />
                <v-text-field v-model="draftDueDate" name="dueDate" label="Due date" type="date" :rules="dueDateRules" />
              </v-form>
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn variant="text" color="secondary" @click="addOpen = false">Cancel</v-btn>
              <v-btn color="primary" variant="elevated" class="oc-cta" :loading="saving" @click="createTodo">
                Add
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>

        <v-dialog v-model="editTodoOpen" max-width="480">
          <v-card>
            <v-card-item>
              <v-card-title>Edit item</v-card-title>
            </v-card-item>
            <v-card-text>
              <v-alert v-if="todoDialogError" type="error" class="mb-4">{{ todoDialogError }}</v-alert>
              <v-form ref="editTodoForm" @submit.prevent="saveTodo">
                <v-text-field v-model="draftTitle" name="todoTitle" label="Todo title" :rules="titleRules" />
                <v-text-field v-model="draftDueDate" name="dueDate" label="Due date" type="date" :rules="dueDateRules" />
              </v-form>
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn variant="text" color="secondary" @click="editTodoOpen = false">Cancel</v-btn>
              <v-btn color="primary" variant="elevated" class="oc-cta" :loading="saving" @click="saveTodo">
                Save
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>

        <v-dialog v-model="deleteTodoOpen" max-width="480">
          <v-card>
            <v-card-item>
              <v-card-title>Delete item</v-card-title>
            </v-card-item>
            <v-card-text>
              <v-alert v-if="todoDialogError" type="error" class="mb-4">{{ todoDialogError }}</v-alert>
              Delete {{ selectedTodo?.title }}?
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn variant="text" color="secondary" @click="deleteTodoOpen = false">Cancel</v-btn>
              <v-btn color="primary" variant="elevated" class="oc-cta" :loading="saving" @click="removeTodo">
                Delete
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>
      </v-card>
    </v-dialog>
  </v-container>
</template>
