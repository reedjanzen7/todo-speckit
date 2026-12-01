<script setup>
import { onMounted, ref } from "vue";
import listServices from "../services/listServices.js";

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

const nameRules = [(value) => !!value?.trim() || "List name is required."];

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
  </v-container>
</template>
